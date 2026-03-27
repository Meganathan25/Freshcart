import { StoreLayout } from "@/components/store/StoreLayout";

export default function DriverDashboard() {
    return (
        <StoreLayout>
            <div className="container mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold mb-4">Driver Dashboard</h1>
                <p className="text-slate-600 text-sm">
                    Welcome, driver. Here you will see your assigned orders and actions.
                </p>
                {/* Later: list of assigned orders, buttons to mark picked up / delivered, etc. */}
            </div>
        </StoreLayout>
    );
}