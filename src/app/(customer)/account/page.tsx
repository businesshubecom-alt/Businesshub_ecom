"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAppDispatch, useAuth } from "@/hooks";
import type { UploadedImage } from "@/lib/cloudinary";
import { userService } from "@/services/user.service";
import { setAuthUser } from "@/store/slices/authSlice";
import { errMsg } from "@/utils/format";
import { CloudinaryUploader } from "@/components/common/CloudinaryUploader";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ProfilePage() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [avatar, setAvatar] = useState<UploadedImage[]>(
    user?.avatarUrl ? [{ url: user.avatarUrl, publicId: "profile" }] : [],
  );
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await userService.updateProfile({
        fullName: fullName.trim() || user.fullName,
        phone: phone.trim() || user.phone,
        avatarUrl: avatar[0]?.url ?? null,
      });
      dispatch(setAuthUser(updated));
      toast.success("Profile updated");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Profile Settings"
        description="Manage your personal information and partner referral code"
        actions={<StatusBadge status={user.status} />}
      />

      <form onSubmit={(e) => void save(e)} className="grid gap-5 rounded-xl border bg-card p-6 shadow-card sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="p-name">Full Name</Label>
          <Input id="p-name" value={fullName || user.fullName} onChange={(e) => setFullName(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="p-phone">Mobile Number</Label>
          <Input id="p-phone" value={phone || user.phone} onChange={(e) => setPhone(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label>Email Address</Label>
          <Input value={user.email} disabled />
        </div>
        <div className="space-y-1.5">
          <Label>Your Referral Code</Label>
          <Input value={user.referralCode} disabled className="font-mono font-bold text-primary" />
        </div>
        <div className="sm:col-span-2">
          <Label className="mb-2 block">Profile Photo (Cloudinary)</Label>
          <CloudinaryUploader
            folder={`profiles/${user.id}`}
            value={avatar}
            onChange={setAvatar}
            label="Upload Profile Image"
          />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </form>
    </div>
  );
}
