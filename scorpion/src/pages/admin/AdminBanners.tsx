// adminbanner.tsx

import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, ImageIcon } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { API_BASE_URL } from "@/lib/api"; // PHP API base URL

interface Banner {
  id: string;
  title: string;
  image_url: string;
  link_type: string | null;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
}

interface BannerFormData {
  title: string;
  image_url: string;
  link_type: string;
  link_url: string;
  sort_order: string; // still sent to API but hidden from UI
  is_active: boolean;
  start_date: string; // "yyyy-MM-dd" or ""
  end_date: string;   // "yyyy-MM-dd" or ""
}

const initialFormData: BannerFormData = {
  title: "",
  image_url: "",
  link_type: "none",
  link_url: "",
  sort_order: "0",
  is_active: true,
  start_date: "",
  end_date: "",
};

export default function AdminBanners() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [formData, setFormData] = useState<BannerFormData>(initialFormData);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // LIST BANNERS
  const { data: banners, isLoading } = useQuery<Banner[]>({
    queryKey: ["admin-banners"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-banners.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load banners");
      return (await res.json()) as Banner[];
    },
  });

  // CREATE
  const createMutation = useMutation({
    mutationFn: async (data: BannerFormData) => {
      const res = await fetch(`${API_BASE_URL}/admin-banners.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to create banner");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
      toast({ title: "Banner created successfully" });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error creating banner",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // UPDATE
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: BannerFormData }) => {
      const res = await fetch(
        `${API_BASE_URL}/admin-banners.php?id=${encodeURIComponent(id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to update banner");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
      toast({ title: "Banner updated successfully" });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error updating banner",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // DELETE
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(
        `${API_BASE_URL}/admin-banners.php?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to delete banner");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
      toast({ title: "Banner deleted successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting banner",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingBanner(null);
    setFormData(initialFormData);
  };

  const handleEdit = (banner: Banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      image_url: banner.image_url,
      link_type: banner.link_type || "none",
      link_url: banner.link_url || "",
      sort_order: String(banner.sort_order),
      is_active: banner.is_active,
      start_date: banner.start_date
        ? format(new Date(banner.start_date), "yyyy-MM-dd")
        : "",
      end_date: banner.end_date
        ? format(new Date(banner.end_date), "yyyy-MM-dd")
        : "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBanner) {
      updateMutation.mutate({ id: editingBanner.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const isScheduled = (banner: Banner) => {
    const now = new Date();
    if (banner.start_date && new Date(banner.start_date) > now) return "scheduled";
    if (banner.end_date && new Date(banner.end_date) < now) return "expired";
    return "active";
  };

  const columns: Column<Banner>[] = [
    {
      header: "Banner",
      cell: (banner) => (
        <div className="flex items-center gap-3">
          {banner.image_url ? (
            <img
              src={banner.image_url}
              alt={banner.title}
              className="h-12 w-20 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-12 w-20 items-center justify-center rounded-lg bg-muted">
              <ImageIcon className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <div>
            <p className="font-medium">{banner.title}</p>
            <p className="text-sm text-muted-foreground">
              {banner.link_type === "external"
                ? banner.link_url
                : banner.link_type}
            </p>
          </div>
        </div>
      ),
    },
    {
      header: "Schedule",
      cell: (banner) => (
        <div className="space-y-1">
          {banner.start_date && (
            <p className="text-sm text-muted-foreground">
              Start: {format(new Date(banner.start_date), "MMM d, yyyy")}
            </p>
          )}
          {banner.end_date && (
            <p className="text-sm text-muted-foreground">
              End: {format(new Date(banner.end_date), "MMM d, yyyy")}
            </p>
          )}
          {!banner.start_date && !banner.end_date && (
            <span className="text-sm text-muted-foreground">Always</span>
          )}
        </div>
      ),
    },
    {
      header: "Status",
      cell: (banner) => {
        const status = isScheduled(banner);
        return (
          <div className="flex gap-2">
            <Badge variant={banner.is_active ? "default" : "secondary"}>
              {banner.is_active ? "Active" : "Inactive"}
            </Badge>
            {status === "scheduled" && (
              <Badge className="bg-info text-info-foreground">Scheduled</Badge>
            )}
            {status === "expired" && (
              <Badge variant="secondary">Expired</Badge>
            )}
          </div>
        );
      },
    },
    {
      header: "Actions",
      cell: (banner) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleEdit(banner)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => deleteMutation.mutate(banner.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Banners"
      description="Manage your promotional banners and carousel slides"
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                setEditingBanner(null);
                setFormData(initialFormData);
              }}>
                <Plus className="mr-2 h-4 w-4" />
                Add Banner
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editingBanner ? "Edit Banner" : "Add New Banner"}
                </DialogTitle>
                <DialogDescription>
                  Fill in the banner details below
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Banner Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image_url">Image URL *</Label>
                  <Input
                    id="image_url"
                    value={formData.image_url}
                    onChange={(e) =>
                      setFormData({ ...formData, image_url: e.target.value })
                    }
                    placeholder="https://..."
                    required
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="link_type">Link Type</Label>
                    <Select
                      value={formData.link_type}
                      onValueChange={(value) =>
                        setFormData({ ...formData, link_type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Link</SelectItem>
                        <SelectItem value="category">Category</SelectItem>
                        <SelectItem value="product">Product</SelectItem>
                        <SelectItem value="external">External URL</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {formData.link_type === "external" && (
                    <div className="space-y-2">
                      <Label htmlFor="link_url">Link URL</Label>
                      <Input
                        id="link_url"
                        value={formData.link_url}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            link_url: e.target.value,
                          })
                        }
                        placeholder="https://..."
                      />
                    </div>
                  )}
                </div>

                {/* Schedule fields only (order removed from UI) */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="start_date">Start Date</Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={formData.start_date}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          start_date: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end_date">End Date</Label>
                    <Input
                      id="end_date"
                      type="date"
                      value={formData.end_date}
                      onChange={(e) =>
                        setFormData({ ...formData, end_date: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_active: checked })
                    }
                  />
                  <Label htmlFor="is_active">Active</Label>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCloseDialog}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      createMutation.isPending || updateMutation.isPending
                    }
                  >
                    {editingBanner ? "Save Changes" : "Create Banner"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <DataTable
          columns={columns}
          data={banners || []}
          isLoading={isLoading}
          emptyMessage="No banners found. Add your first banner!"
        />
      </div>
    </AdminLayout>
  );
}