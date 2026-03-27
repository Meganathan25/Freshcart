// src/pages/store/Notifications.tsx
import { useEffect, useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

interface Notification {
    id: number;
    user_id: number;
    title: string;
    message: string;
    type: string;
    is_read: 0 | 1;
    created_at: string;
    read_at: string | null;
    data?: any; // backend returns object (decoded) or string (JSON)
}

function getMetaFromNotification(n: Notification): any {
    if (!n.data) return {};
    let d: any = n.data;

    // If backend returns JSON string, parse it
    if (typeof d === "string") {
        try {
            d = JSON.parse(d);
        } catch {
            return {};
        }
    }

    return d && typeof d === "object" ? d : {};
}

function getOrderIdFromNotification(n: Notification): number | null {
    const d = getMetaFromNotification(n);

    if (typeof d?.order_id === "number") return d.order_id;
    if (typeof d?.order_id === "string") {
        const parsed = parseInt(d.order_id, 10);
        return Number.isNaN(parsed) ? null : parsed;
    }
    return null;
}

export default function Notifications() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [items, setItems] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [marking, setMarking] = useState(false);

    // feedback UI state
    const [activeFeedbackId, setActiveFeedbackId] = useState<number | null>(null);
    const [rating, setRating] = useState<number | null>(null);
    const [comment, setComment] = useState("");
    const [submittingFeedback, setSubmittingFeedback] = useState(false);
    const [feedbackError, setFeedbackError] = useState<string | null>(null);

    // track which notifications have been rated in this session
    const [ratedIds, setRatedIds] = useState<number[]>([]);

    useEffect(() => {
        window.scrollTo(0, 0);

        async function load() {
            if (!user?.id) {
                setError("Please sign in to see your notifications.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError(null);

                const url = `http://localhost/quickcart-api/notifications/get-notifications.php?user_id=${user.id}`;
                const res = await fetch(url, { credentials: "include" });
                const json = await res.json();

                if (!json.success) throw new Error(json.message || "Failed to load notifications");
                setItems(json.data || []);
            } catch (e: any) {
                setError(e.message || "Error loading notifications");
            } finally {
                setLoading(false);
            }
        }

        load();
    }, [user?.id]);

    const unreadCount = items.filter((n) => n.is_read === 0).length;

    const handleMarkAllRead = async () => {
        if (!user?.id || unreadCount === 0) return;

        try {
            setMarking(true);
            setError(null);

            const res = await fetch("http://localhost/quickcart-api/notifications/mark-read.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ user_id: user.id, all: true }),
            });

            const json = await res.json();
            if (!json.success) throw new Error(json.message || "Failed to mark as read");

            const now = new Date().toISOString();
            setItems((prev) =>
                prev.map((n) => (n.is_read === 0 ? { ...n, is_read: 1, read_at: n.read_at ?? now } : n))
            );
        } catch (e: any) {
            setError(e.message || "Error updating notifications");
        } finally {
            setMarking(false);
        }
    };

    // When clicking "Rate this order"
    const openFeedbackFor = (notif: Notification) => {
        setFeedbackError(null);
        setActiveFeedbackId(notif.id);
        setRating(null);
        setComment("");
    };

    const handleSubmitFeedback = async (e: FormEvent, notif: Notification) => {
        e.preventDefault();

        if (!user?.id) {
            setFeedbackError("Please sign in to submit feedback.");
            return;
        }

        const orderId = getOrderIdFromNotification(notif);
        if (!orderId) {
            setFeedbackError("Cannot find order information for this notification.");
            return;
        }

        if (!rating || rating < 1 || rating > 5) {
            setFeedbackError("Please select a rating between 1 and 5 stars.");
            return;
        }

        try {
            setSubmittingFeedback(true);
            setFeedbackError(null);

            const res = await fetch("http://localhost/quickcart-api/order-feedback.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    order_id: orderId,
                    user_id: user.id,
                    rating,
                    comment,
                }),
            });

            const json = await res.json();
            if (!json.success) throw new Error(json.error || "Failed to submit feedback");

            // Mark this notification as rated in UI and close the form
            setRatedIds((prev) => (prev.includes(notif.id) ? prev : [...prev, notif.id]));
            setActiveFeedbackId(null);
            setRating(null);
            setComment("");
        } catch (err: any) {
            setFeedbackError(err.message || "Error submitting feedback");
        } finally {
            setSubmittingFeedback(false);
        }
    };

    return (
        <div className="container mx-auto px-4 py-8 max-w-3xl">
            <div className="flex items-center justify-between mb-2">
                <h1 className="text-2xl font-semibold">Notifications</h1>

                {unreadCount > 0 && (
                    <button
                        type="button"
                        onClick={handleMarkAllRead}
                        disabled={marking}
                        className="text-xs font-medium text-emerald-600 hover:text-emerald-700 disabled:opacity-60"
                    >
                        {marking ? "Marking..." : `${unreadCount} unread – Mark all as read`}
                    </button>
                )}
            </div>

            <p className="text-sm text-slate-500 mb-6">
                See updates about your orders, offers, and account activity.
            </p>

            <div className="rounded-xl border bg-white p-6 shadow-sm">
                {loading && <p className="text-sm text-slate-500">Loading...</p>}

                {!loading && error && <p className="text-sm text-red-600">{error}</p>}

                {!loading && !error && items.length === 0 && (
                    <p className="text-sm text-slate-500">You don&apos;t have any notifications yet.</p>
                )}

                {!loading && !error && items.length > 0 && (
                    <ul className="space-y-4">
                        {items.map((n) => {
                            const typeLower = String(n.type || "").toLowerCase();
                            const isOrderNotif = typeLower === "order" || typeLower === "order_delivered";

                            const meta = getMetaFromNotification(n);
                            const orderId = getOrderIdFromNotification(n);

                            // from backend notifications we set status for delivery events
                            const status: string | undefined = meta?.status; // "out_for_delivery" | "delivered"

                            // feedback notifications include rating in data
                            const ratedFromServer = meta?.rating != null;
                            const hasRated = ratedFromServer || ratedIds.includes(n.id);

                            const showFeedbackForm = activeFeedbackId === n.id;

                            return (
                                <li
                                    key={n.id}
                                    className={`rounded-lg border border-slate-100 p-4 text-sm ${n.is_read === 0 ? "bg-emerald-50/40" : "bg-white"
                                        }`}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <div
                                            className={
                                                n.is_read === 0 ? "font-semibold text-slate-900" : "font-medium text-slate-800"
                                            }
                                        >
                                            {n.title}
                                        </div>
                                        <span className="text-[11px] text-slate-400">
                                            {new Date(n.created_at).toLocaleString()}
                                        </span>
                                    </div>

                                    <div className="text-slate-700 mb-1">{n.message}</div>

                                    {n.type && (
                                        <div className="mt-1 text-[11px] uppercase tracking-wide text-slate-400">
                                            {n.type}
                                        </div>
                                    )}

                                    {isOrderNotif && (
                                        <div className="mt-3">
                                            {/* OUT FOR DELIVERY => View process (auto track) */}
                                            {status === "out_for_delivery" && orderId && (
                                                <button
                                                    type="button"
                                                    className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                                                    onClick={() => {
                                                        // correct route from your App.tsx:
                                                        // /shop/order/:id
                                                        // add ?track=1 so OrderDetails can auto-load driver location
                                                        navigate(`/shop/order/${orderId}?track=1`);
                                                    }}
                                                >
                                                    View process
                                                </button>
                                            )}

                                            {/* DELIVERED => Rate this order */}
                                            {status === "delivered" && (
                                                <>
                                                    {hasRated && !showFeedbackForm && (
                                                        <p className="text-xs font-medium text-emerald-600">
                                                            Thank you for your feedback!
                                                        </p>
                                                    )}

                                                    {!hasRated && !showFeedbackForm && (
                                                        <button
                                                            type="button"
                                                            className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                                                            onClick={() => openFeedbackFor(n)}
                                                        >
                                                            Rate this order
                                                        </button>
                                                    )}

                                                    {!hasRated && showFeedbackForm && (
                                                        <form
                                                            onSubmit={(e) => handleSubmitFeedback(e, n)}
                                                            className="mt-3 space-y-3 border-t border-slate-100 pt-3"
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-xs font-medium text-slate-700">Rating:</span>
                                                                {[1, 2, 3, 4, 5].map((star) => (
                                                                    <button
                                                                        key={star}
                                                                        type="button"
                                                                        onClick={() => setRating(star)}
                                                                        className={`text-lg ${rating && rating >= star ? "text-yellow-400" : "text-slate-300"
                                                                            }`}
                                                                    >
                                                                        ★
                                                                    </button>
                                                                ))}
                                                            </div>

                                                            <div>
                                                                <textarea
                                                                    className="w-full rounded-md border border-slate-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                                                    rows={3}
                                                                    placeholder="Write your feedback (optional)..."
                                                                    value={comment}
                                                                    onChange={(e) => setComment(e.target.value)}
                                                                />
                                                            </div>

                                                            {feedbackError && <p className="text-xs text-red-600">{feedbackError}</p>}

                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="submit"
                                                                    disabled={submittingFeedback}
                                                                    className="inline-flex items-center rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                                                >
                                                                    {submittingFeedback ? "Submitting..." : "Submit feedback"}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="text-xs text-slate-500 hover:text-slate-700"
                                                                    onClick={() => {
                                                                        setActiveFeedbackId(null);
                                                                        setFeedbackError(null);
                                                                        setRating(null);
                                                                        setComment("");
                                                                    }}
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </div>
                                                        </form>
                                                    )}
                                                </>
                                            )}

                                            {/* FEEDBACK notification (Thanks for your feedback) => show thank you */}
                                            {!status && ratedFromServer && (
                                                <p className="text-xs font-medium text-emerald-600">
                                                    Thank you for your feedback!
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}