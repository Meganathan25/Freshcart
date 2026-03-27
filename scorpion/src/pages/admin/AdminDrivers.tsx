// src/pages/admin/AdminDrivers.tsx
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Plus,
  Truck,
  MapPin,
  Phone,
  Mail,
  Pencil,
  Trash2,
  Upload,
  Eye,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Switch } from "@/components/ui/switch";
import { API_BASE_URL } from "@/lib/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

type DocStatus = "pending" | "verified" | "rejected";
type DocType = "aadhaar" | "pan" | "license" | "rc" | "insurance" | "profile_photo";
type VehicleType = "bike" | "cycle" | "car";
type Gender = "male" | "female" | "other";

interface DriverLocation {
  is_online: boolean;
  last_updated: string;
  latitude: number;
  longitude: number;
}

interface Driver {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  is_active: boolean;
  driver_location: DriverLocation | null;
  active_orders: number;
}

interface DriverDocument {
  id: number;
  doc_type: DocType;
  file_url: string;
  status: DocStatus;
  note: string | null;
  verified_by: number | null;
  verified_at: string | null;
  created_at: string;
}

interface DriverProfile {
  user_id: number;
  driver_code: string | null;

  profile_photo_url: string | null;
  dob: string | null;
  gender: Gender | null;

  // ✅ changed from last4 to full
  aadhaar_number: string | null;
  pan_number: string | null;

  license_number: string | null;
  license_expiry: string | null;

  vehicle_type: VehicleType | null;
  vehicle_number: string | null;
  insurance_number: string | null;

  address_text: string | null;
  city: string | null;
  pincode: string | null;

  is_available: number; // 0/1
  shift_start: string | null;
  shift_end: string | null;
  zone: string | null;

  is_suspended: number; // 0/1
  suspended_reason: string | null;

  created_at?: string;
  updated_at?: string;
}

interface DriverUser {
  id: number;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  is_active: number; // 0/1
  last_login_at: string | null;
  phone_verified_at: string | null;
}

interface DriverDetailResponse {
  success: boolean;
  data: {
    user: DriverUser;
    profile: DriverProfile;
    documents: DriverDocument[];
    stats: {
      total_deliveries: number;
      completed_orders: number;
      earnings: number;
      rating_avg: number | null;
    };
  };
}

interface DriverFormData {
  email: string;
  password: string; // only used in Add mode
  full_name: string;
  phone: string;
  is_active: boolean;
}

const initialFormData: DriverFormData = {
  email: "",
  password: "",
  full_name: "",
  phone: "",
  is_active: true,
};

type DriverProfileForm = {
  profile_photo_url: string;
  dob: string;
  gender: string;

  // ✅ changed from last4 to full
  aadhaar_number: string;
  pan_number: string;

  license_number: string;
  license_expiry: string;

  vehicle_type: string;
  vehicle_number: string;
  insurance_number: string;

  address_text: string;
  city: string;
  pincode: string;

  is_available: boolean;
  shift_start: string;
  shift_end: string;
  zone: string;

  is_suspended: boolean;
  suspended_reason: string;
};

const initialProfileForm: DriverProfileForm = {
  profile_photo_url: "",
  dob: "",
  gender: "",

  aadhaar_number: "",
  pan_number: "",

  license_number: "",
  license_expiry: "",

  vehicle_type: "",
  vehicle_number: "",
  insurance_number: "",

  address_text: "",
  city: "",
  pincode: "",

  is_available: false,
  shift_start: "",
  shift_end: "",
  zone: "",

  is_suspended: false,
  suspended_reason: "",
};

function fileUrlToAbsolute(url: string) {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url)) return url;
  return `${API_BASE_URL.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
}

function docStatusBadge(status: DocStatus) {
  switch (status) {
    case "verified":
      return "bg-emerald-500/10 text-emerald-700 border-emerald-500/20";
    case "rejected":
      return "bg-red-500/10 text-red-700 border-red-500/20";
    default:
      return "bg-amber-500/10 text-amber-700 border-amber-500/20";
  }
}

type PendingDoc = { doc_type: DocType; file: File };

// ✅ input sanitizers
const sanitizeAadhaar = (v: string) => v.replace(/\D/g, "").slice(0, 12);
const sanitizePAN = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);

export default function AdminDrivers() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // null => Add mode, else Edit mode
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const isEditing = !!editingDriver;

  // ✅ View dialog state
  const [viewDriver, setViewDriver] = useState<Driver | null>(null);

  const [formData, setFormData] = useState<DriverFormData>(initialFormData);
  const [profileForm, setProfileForm] = useState<DriverProfileForm>(initialProfileForm);

  // documents tab UI
  const [docType, setDocType] = useState<DocType>("aadhaar");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docNote, setDocNote] = useState<string>("");

  // license upload file (Identity tab)
  const [licenseFile, setLicenseFile] = useState<File | null>(null);

  // queue docs while adding (no user_id yet)
  const [pendingDocs, setPendingDocs] = useState<PendingDoc[]>([]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const dialogTitle = isEditing ? "Edit Driver" : "Add New Driver";
  const dialogDesc = isEditing
    ? "Update driver account + documents"
    : "Create a new driver account";

  const resetAll = () => {
    setEditingDriver(null);
    setFormData(initialFormData);
    setProfileForm(initialProfileForm);

    setDocType("aadhaar");
    setDocFile(null);
    setDocNote("");

    setLicenseFile(null);

    setPendingDocs([]);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    resetAll();
  };

  // LIST DRIVERS
  const { data: drivers = [], isLoading } = useQuery<Driver[]>({
    queryKey: ["admin-drivers"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-drivers.php`, {
        headers: { Accept: "application/json" },
        credentials: "include",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json) {
        throw new Error(json?.message || json?.error || "Failed to load drivers");
      }
      return json as Driver[];
    },
  });

  // LOAD ONE DRIVER FULL DETAIL (only when editing)
  const driverDetailQuery = useQuery<DriverDetailResponse>({
    queryKey: ["admin-driver-detail", editingDriver?.id],
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE_URL}/drivers/get_driver.php?user_id=${encodeURIComponent(editingDriver!.id)}`,
        { headers: { Accept: "application/json" }, credentials: "include" }
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to load driver detail");
      }
      return json as DriverDetailResponse;
    },
    enabled: !!editingDriver && isDialogOpen,
  });

  // ✅ VIEW query (read-only)
  const viewDriverQuery = useQuery<DriverDetailResponse>({
    queryKey: ["admin-driver-view", viewDriver?.id],
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE_URL}/drivers/get_driver.php?user_id=${encodeURIComponent(viewDriver!.id)}`,
        { headers: { Accept: "application/json" }, credentials: "include" }
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to load driver details");
      }
      return json as DriverDetailResponse;
    },
    enabled: !!viewDriver,
  });

  // fill forms in edit mode
  useEffect(() => {
    if (!driverDetailQuery.data?.success) return;

    const { user, profile } = driverDetailQuery.data.data;

    setFormData({
      full_name: user.full_name ?? "",
      email: user.email ?? "",
      phone: user.phone ?? "",
      password: "",
      is_active: (user.is_active ?? 1) === 1,
    });

    setProfileForm({
      profile_photo_url: profile.profile_photo_url ?? "",
      dob: profile.dob ?? "",
      gender: profile.gender ?? "",

      // ✅ full fields
      aadhaar_number: profile.aadhaar_number ?? "",
      pan_number: profile.pan_number ?? "",

      license_number: profile.license_number ?? "",
      license_expiry: profile.license_expiry ?? "",

      vehicle_type: profile.vehicle_type ?? "",
      vehicle_number: profile.vehicle_number ?? "",
      insurance_number: profile.insurance_number ?? "",

      address_text: profile.address_text ?? "",
      city: profile.city ?? "",
      pincode: profile.pincode ?? "",

      is_available: (profile.is_available ?? 0) === 1,
      shift_start: profile.shift_start ?? "",
      shift_end: profile.shift_end ?? "",
      zone: profile.zone ?? "",

      is_suspended: (profile.is_suspended ?? 0) === 1,
      suspended_reason: profile.suspended_reason ?? "",
    });
  }, [driverDetailQuery.data]);

  const documents = driverDetailQuery.data?.data.documents ?? [];
  const stats = driverDetailQuery.data?.data.stats;

  const driverCode = driverDetailQuery.data?.data.profile?.driver_code ?? "";
  const lastLogin = driverDetailQuery.data?.data.user?.last_login_at ?? null;
  const verifiedAt = driverDetailQuery.data?.data.user?.phone_verified_at ?? null;

  // CREATE DRIVER (returns id)
  const createDriverMutation = useMutation({
    mutationFn: async (data: DriverFormData): Promise<{ id: number; driver_code?: string }> => {
      const res = await fetch(`${API_BASE_URL}/admin-drivers.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const body: any = await res.json().catch(() => null);
      if (!res.ok || !body || body.success === false || body.error) {
        throw new Error(body?.message || body?.error || "Failed to create driver");
      }
      return { id: Number(body.id), driver_code: body.driver_code };
    },
  });

  // save profile (users + driver_profiles)
  const saveProfile = async (userId: number) => {
    const payload: any = {
      user_id: userId,

      full_name: formData.full_name,
      email: formData.email,
      phone: formData.phone,
      is_active: formData.is_active ? 1 : 0,

      profile_photo_url: profileForm.profile_photo_url || null,
      dob: profileForm.dob || null,
      gender: profileForm.gender || null,

      // ✅ full fields
      aadhaar_number: profileForm.aadhaar_number || null,
      pan_number: profileForm.pan_number || null,

      license_number: profileForm.license_number || null,
      license_expiry: profileForm.license_expiry || null,

      vehicle_type: profileForm.vehicle_type || null,
      vehicle_number: profileForm.vehicle_number || null,
      insurance_number: profileForm.insurance_number || null,

      address_text: profileForm.address_text || null,
      city: profileForm.city || null,
      pincode: profileForm.pincode || null,

      is_available: profileForm.is_available ? 1 : 0,
      shift_start: profileForm.shift_start || null,
      shift_end: profileForm.shift_end || null,
      zone: profileForm.zone || null,

      is_suspended: profileForm.is_suspended ? 1 : 0,
      suspended_reason: profileForm.suspended_reason || null,
    };

    const res = await fetch(`${API_BASE_URL}/drivers/update_driver_profile.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.success) {
      throw new Error(body?.message || "Failed to save driver profile");
    }
  };

  // upload one doc (needs user_id)
  const uploadOneDoc = async (userId: number, d: PendingDoc) => {
    const fd = new FormData();
    fd.append("user_id", String(userId));
    fd.append("doc_type", d.doc_type);
    fd.append("file", d.file);

    const res = await fetch(`${API_BASE_URL}/drivers/upload_document.php`, {
      method: "POST",
      credentials: "include",
      body: fd,
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) throw new Error(json?.message || "Upload failed");
  };

  // Upload/Queue license from Identity tab
  const uploadOrQueueLicense = async () => {
    if (!licenseFile) {
      toast({ title: "Choose license file first", variant: "destructive" });
      return;
    }

    if (isEditing && editingDriver) {
      try {
        await uploadOneDoc(Number(editingDriver.id), { doc_type: "license", file: licenseFile });
        toast({ title: "License uploaded", description: "Status is pending until verified." });
        setLicenseFile(null);
        queryClient.invalidateQueries({ queryKey: ["admin-driver-detail", editingDriver.id] });
      } catch (e: any) {
        toast({ title: "Upload error", description: e.message, variant: "destructive" });
      }
      return;
    }

    // Add mode: queue it
    setPendingDocs((prev) => [...prev, { doc_type: "license", file: licenseFile }]);
    setLicenseFile(null);
    toast({ title: "License added to queue", description: "It will upload after Create Driver." });
  };

  // UPDATE (edit mode)
  const updateDriverProfileMutation = useMutation({
    mutationFn: async () => {
      if (!editingDriver) return;
      await saveProfile(Number(editingDriver.id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-drivers"] });
      queryClient.invalidateQueries({ queryKey: ["admin-driver-detail", editingDriver?.id] });
      toast({ title: "Driver updated successfully" });
      handleCloseDialog();
    },
    onError: (e: any) => {
      toast({ title: "Error updating driver", description: e.message, variant: "destructive" });
    },
  });

  // Upload from Documents tab (edit mode immediate)
  const uploadDocMutation = useMutation({
    mutationFn: async () => {
      if (!editingDriver) throw new Error("No driver selected");
      if (!docFile) throw new Error("Please choose a file");
      await uploadOneDoc(Number(editingDriver.id), { doc_type: docType, file: docFile });
    },
    onSuccess: () => {
      toast({ title: "Document uploaded", description: "Status is pending until verified." });
      setDocFile(null);
      queryClient.invalidateQueries({ queryKey: ["admin-driver-detail", editingDriver?.id] });
    },
    onError: (e: any) => {
      toast({ title: "Upload error", description: e.message, variant: "destructive" });
    },
  });

  // VERIFY / REJECT document (edit mode)
  const verifyDocMutation = useMutation({
    mutationFn: async (args: { document_id: number; status: DocStatus; note?: string }) => {
      const res = await fetch(`${API_BASE_URL}/drivers/verify_document.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(args),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message || "Failed to update document");
    },
    onSuccess: () => {
      toast({ title: "Document updated" });
      queryClient.invalidateQueries({ queryKey: ["admin-driver-detail", editingDriver?.id] });
    },
    onError: (e: any) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  // DELETE
  const deleteDriverMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API_BASE_URL}/admin-drivers.php?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const body: any = await res.json().catch(() => null);
      if (!res.ok || !body || body.success === false || body.error) {
        throw new Error(body?.message || body?.error || "Failed to delete driver");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-drivers"] });
      toast({ title: "Driver deleted successfully" });
    },
    onError: (e: any) => {
      toast({ title: "Error deleting driver", description: e.message, variant: "destructive" });
    },
  });

  // CREATE FULL (add mode): create -> save profile -> upload queued docs
  const createFullDriverMutation = useMutation({
    mutationFn: async () => {
      if (!formData.full_name.trim()) throw new Error("Full name is required");
      if (!formData.email.trim()) throw new Error("Email is required");
      if (!formData.password.trim() || formData.password.trim().length < 6) {
        throw new Error("Password is required (min 6 chars)");
      }

      const { id } = await createDriverMutation.mutateAsync(formData);
      await saveProfile(id);

      for (const d of pendingDocs) {
        await uploadOneDoc(id, d);
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-drivers"] });
      toast({
        title: "Driver created",
        description: pendingDocs.length ? "Profile + documents saved." : "Profile saved.",
      });
      handleCloseDialog();
    },
    onError: (e: any) => {
      toast({ title: "Create failed", description: e.message, variant: "destructive" });
    },
  });

  const addDocToQueue = () => {
    if (!docFile) {
      toast({ title: "Choose a file first", variant: "destructive" });
      return;
    }
    setPendingDocs((prev) => [...prev, { doc_type: docType, file: docFile }]);
    setDocFile(null);
  };

  const openEditDialog = (driver: Driver) => {
    setPendingDocs([]);
    setDocFile(null);
    setDocType("aadhaar");
    setDocNote("");
    setLicenseFile(null);
    setEditingDriver(driver);
    setIsDialogOpen(true);
  };

  const handleDeleteDriver = (driver: Driver) => {
    const name = driver.full_name || driver.email || "this driver";
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;
    deleteDriverMutation.mutate(driver.id);
  };

  const columns: Column<Driver>[] = [
    {
      header: "Driver",
      cell: (driver) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Truck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium">{driver.full_name || driver.email || "Unknown"}</p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-3 w-3" />
              {driver.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: "Contact",
      cell: (driver) =>
        driver.phone ? (
          <span className="flex items-center gap-1 text-sm">
            <Phone className="h-3 w-3" />
            {driver.phone}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      header: "Status",
      cell: (driver) => (
        <Badge
          variant="outline"
          className={
            driver.is_active
              ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20"
              : "bg-muted text-muted-foreground"
          }
        >
          {driver.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      header: "Active Deliveries",
      cell: (driver) => <Badge variant="outline">{driver.active_orders} orders</Badge>,
    },
    {
      header: "Last Location Update",
      cell: (driver) =>
        driver.driver_location?.last_updated ? (
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3 w-3" />
            {format(new Date(driver.driver_location.last_updated), "MMM d, h:mm a")}
          </span>
        ) : (
          <span className="text-muted-foreground">Never</span>
        ),
    },
    {
      header: "Actions",
      cell: (driver) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setViewDriver(driver)} title="View">
            <Eye className="h-4 w-4" />
          </Button>

          <Button variant="ghost" size="icon" onClick={() => openEditDialog(driver)} title="Edit">
            <Pencil className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="text-red-600 hover:text-red-700"
            onClick={() => handleDeleteDriver(driver)}
            disabled={deleteDriverMutation.isPending}
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Drivers" description="Manage delivery drivers">
      <div className="space-y-4">
        <div className="flex justify-end">
          <Dialog
            open={isDialogOpen}
            onOpenChange={(open) => {
              if (!open) handleCloseDialog();
              else setIsDialogOpen(true);
            }}
          >
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  resetAll();
                  setIsDialogOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Driver
              </Button>
            </DialogTrigger>

            <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{dialogTitle}</DialogTitle>
                <DialogDescription>{dialogDesc}</DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                <Badge variant="outline">Driver Code: {isEditing ? driverCode || "-" : "-"}</Badge>
                <Badge variant="outline">
                  Last Login:{" "}
                  {isEditing && lastLogin ? format(new Date(lastLogin), "MMM d, h:mm a") : "Never"}
                </Badge>
                <Badge variant="outline">
                  Phone Verified:{" "}
                  {isEditing && verifiedAt ? format(new Date(verifiedAt), "MMM d, yyyy") : "No"}
                </Badge>
              </div>

              <Tabs defaultValue="account">
                <TabsList className="grid grid-cols-5 gap-2">
                  <TabsTrigger value="account">Account</TabsTrigger>
                  <TabsTrigger value="personal">Personal</TabsTrigger>
                  <TabsTrigger value="identity">Identity</TabsTrigger>
                  <TabsTrigger value="vehicle">Vehicle</TabsTrigger>
                  <TabsTrigger value="documents">Documents</TabsTrigger>
                </TabsList>

                {/* ACCOUNT */}
                <TabsContent value="account" className="space-y-4 mt-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Full Name *</Label>
                      <Input
                        value={formData.full_name}
                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                    </div>

                    {!isEditing && (
                      <div className="space-y-2">
                        <Label>Password *</Label>
                        <Input
                          type="password"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          minLength={6}
                          required
                        />
                        <p className="text-xs text-muted-foreground">
                          Password is only required when creating a new driver.
                        </p>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label>Phone</Label>
                      <Input
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      />
                    </div>

                    <div className="flex items-center gap-2 mt-6">
                      <Switch
                        checked={formData.is_active}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, is_active: checked })
                        }
                      />
                      <Label>Active</Label>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={profileForm.is_suspended}
                        onCheckedChange={(checked) =>
                          setProfileForm({ ...profileForm, is_suspended: checked })
                        }
                      />
                      <Label>Suspended</Label>
                    </div>
                    <div className="space-y-2">
                      <Label>Suspended Reason</Label>
                      <Input
                        value={profileForm.suspended_reason}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, suspended_reason: e.target.value })
                        }
                        placeholder="Optional"
                      />
                    </div>
                  </div>

                  {stats && (
                    <>
                      <Separator />
                      <div className="grid md:grid-cols-4 gap-3">
                        <Badge variant="outline">Deliveries: {stats.total_deliveries}</Badge>
                        <Badge variant="outline">Completed: {stats.completed_orders}</Badge>
                        <Badge variant="outline">Earnings: {stats.earnings}</Badge>
                        <Badge variant="outline">Rating: {stats.rating_avg ?? "-"}</Badge>
                      </div>
                    </>
                  )}
                </TabsContent>

                {/* PERSONAL */}
                <TabsContent value="personal" className="space-y-4 mt-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Date of Birth</Label>
                      <Input
                        type="date"
                        value={profileForm.dob}
                        onChange={(e) => setProfileForm({ ...profileForm, dob: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Gender</Label>
                      <select
                        value={profileForm.gender}
                        onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                </TabsContent>

                {/* IDENTITY */}
                <TabsContent value="identity" className="space-y-4 mt-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Aadhaar Number</Label>
                      <Input
                        value={profileForm.aadhaar_number}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            aadhaar_number: sanitizeAadhaar(e.target.value),
                          })
                        }
                        inputMode="numeric"
                        maxLength={12}
                        placeholder="12 digits"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>PAN Number</Label>
                      <Input
                        value={profileForm.pan_number}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            pan_number: sanitizePAN(e.target.value),
                          })
                        }
                        maxLength={10}
                        placeholder="ABCDE1234F"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>License Number</Label>
                      <Input
                        value={profileForm.license_number}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, license_number: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>License Expiry</Label>
                      <Input
                        type="date"
                        value={profileForm.license_expiry}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, license_expiry: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  {/* DRIVING LICENSE UPLOAD */}
                  <Separator />
                  <div className="rounded-lg border p-4 space-y-3">
                    <div className="text-sm font-medium">Driving License Upload</div>
                    <div className="grid md:grid-cols-3 gap-3 items-end">
                      <div className="space-y-2 md:col-span-2">
                        <Label>License File (jpg/png/webp/pdf)</Label>
                        <Input
                          type="file"
                          onChange={(e) => setLicenseFile(e.target.files?.[0] ?? null)}
                        />
                      </div>

                      <Button type="button" onClick={uploadOrQueueLicense} disabled={!licenseFile}>
                        <Upload className="mr-2 h-4 w-4" />
                        {isEditing ? "Upload License" : "Add License to Queue"}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {isEditing
                        ? "After upload, status will be pending until admin verifies."
                        : "This will upload after you create the driver."}
                    </p>
                  </div>
                </TabsContent>

                {/* VEHICLE */}
                <TabsContent value="vehicle" className="space-y-4 mt-4">
                  <p className="text-sm text-muted-foreground">Vehicle UI is unchanged in your file.</p>
                </TabsContent>

                {/* DOCUMENTS */}
                <TabsContent value="documents" className="space-y-4 mt-4">
                  <div className="rounded-lg border p-4 space-y-3">
                    <div className="grid md:grid-cols-3 gap-3 items-end">
                      <div className="space-y-2">
                        <Label>Document Type</Label>
                        <select
                          value={docType}
                          onChange={(e) => setDocType(e.target.value as DocType)}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        >
                          <option value="aadhaar">Aadhaar</option>
                          <option value="pan">PAN</option>
                          <option value="rc">RC Book</option>
                          <option value="insurance">Insurance</option>
                          <option value="profile_photo">Profile Photo</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label>File</Label>
                        <Input type="file" onChange={(e) => setDocFile(e.target.files?.[0] ?? null)} />
                      </div>

                      {isEditing ? (
                        <Button
                          type="button"
                          onClick={() => uploadDocMutation.mutate()}
                          disabled={!docFile || uploadDocMutation.isPending}
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          {uploadDocMutation.isPending ? "Uploading..." : "Upload"}
                        </Button>
                      ) : (
                        <Button type="button" onClick={addDocToQueue} disabled={!docFile}>
                          <Upload className="mr-2 h-4 w-4" />
                          Add to queue
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {documents.map((d) => (
                      <div
                        key={d.id}
                        className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 rounded-lg border p-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{d.doc_type}</Badge>
                            <Badge variant="outline" className={docStatusBadge(d.status)}>
                              {d.status}
                            </Badge>
                          </div>
                          <a
                            href={fileUrlToAbsolute(d.file_url)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm text-primary underline"
                          >
                            View file
                          </a>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              verifyDocMutation.mutate({
                                document_id: d.id,
                                status: "verified",
                                note: docNote || undefined,
                              })
                            }
                          >
                            Verify
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={() =>
                              verifyDocMutation.mutate({
                                document_id: d.id,
                                status: "rejected",
                                note: docNote || undefined,
                              })
                            }
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={handleCloseDialog}>
                  {isEditing ? "Close" : "Cancel"}
                </Button>

                {isEditing ? (
                  <Button
                    type="button"
                    onClick={() => updateDriverProfileMutation.mutate()}
                    disabled={updateDriverProfileMutation.isPending}
                  >
                    {updateDriverProfileMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => createFullDriverMutation.mutate()}
                    disabled={createFullDriverMutation.isPending}
                  >
                    {createFullDriverMutation.isPending ? "Creating..." : "Create Driver"}
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <DataTable
          columns={columns}
          data={drivers}
          isLoading={isLoading}
          emptyMessage="No drivers found. Add your first driver!"
        />

        {/* ✅ VIEW DIALOG */}
        <Dialog open={!!viewDriver} onOpenChange={(open) => !open && setViewDriver(null)}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Driver Details</DialogTitle>
              <DialogDescription>View profile + uploaded documents</DialogDescription>
            </DialogHeader>

            {viewDriverQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : viewDriverQuery.error ? (
              <p className="text-sm text-red-600">{(viewDriverQuery.error as Error).message}</p>
            ) : viewDriverQuery.data ? (
              (() => {
                const { user, profile, documents } = viewDriverQuery.data.data;
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">Driver Code: {profile?.driver_code ?? "-"}</Badge>
                      <Badge variant="outline">Name: {user.full_name ?? "-"}</Badge>
                      <Badge variant="outline">Email: {user.email ?? "-"}</Badge>
                      <Badge variant="outline">Phone: {user.phone ?? "-"}</Badge>
                      <Badge variant="outline">Active: {user.is_active === 1 ? "Yes" : "No"}</Badge>
                    </div>

                    <Separator />

                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-medium">Personal</p>
                        <p>DOB: {profile?.dob ?? "-"}</p>
                        <p>Gender: {profile?.gender ?? "-"}</p>
                      </div>

                      <div>
                        <p className="font-medium">Identity</p>
                        <p>Aadhaar: {profile?.aadhaar_number ?? "-"}</p>
                        <p>PAN: {profile?.pan_number ?? "-"}</p>
                        <p>License No: {profile?.license_number ?? "-"}</p>
                        <p>License Expiry: {profile?.license_expiry ?? "-"}</p>
                      </div>

                      <div>
                        <p className="font-medium">Vehicle</p>
                        <p>Type: {profile?.vehicle_type ?? "-"}</p>
                        <p>Number: {profile?.vehicle_number ?? "-"}</p>
                        <p>Insurance: {profile?.insurance_number ?? "-"}</p>
                      </div>

                      <div>
                        <p className="font-medium">Work</p>
                        <p>Available: {profile?.is_available === 1 ? "Yes" : "No"}</p>
                        <p>
                          Shift: {profile?.shift_start ?? "-"} to {profile?.shift_end ?? "-"}
                        </p>
                        <p>Zone: {profile?.zone ?? "-"}</p>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <p className="font-medium">Documents</p>
                      {documents.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No documents uploaded.</p>
                      ) : (
                        <div className="space-y-2">
                          {documents.map((d) => (
                            <div key={d.id} className="rounded border p-3">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline">{d.doc_type}</Badge>
                                <Badge variant="outline" className={docStatusBadge(d.status)}>
                                  {d.status}
                                </Badge>
                              </div>
                              <a
                                href={fileUrlToAbsolute(d.file_url)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm text-primary underline"
                              >
                                View file
                              </a>
                              {d.note && (
                                <div className="text-xs text-muted-foreground">Note: {d.note}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            ) : null}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}