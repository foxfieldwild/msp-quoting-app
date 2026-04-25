"use client";
import { useState, useRef, useTransition } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBrowserClient } from "@/lib/supabase/client";
import type { Settings } from "@/lib/db/queries";
import { updateSettings, clearLogo } from "./actions";

export function SettingsForm({
  settings,
  logoPublicUrl,
}: {
  settings: Settings;
  logoPublicUrl: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [logoPath, setLogoPath] = useState(settings.logo_storage_path ?? "");
  const [logoPreview, setLogoPreview] = useState(logoPublicUrl);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleLogoUpload(file: File) {
    setUploading(true);
    try {
      const sb = createBrowserClient();
      const ext = file.name.split(".").pop() || "png";
      const path = `logo-${Date.now()}.${ext}`;
      const { error } = await sb.storage
        .from("logos")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data: pub } = sb.storage.from("logos").getPublicUrl(path);
      setLogoPath(path);
      setLogoPreview(pub.publicUrl);
      toast.success("Logo uploaded. Click Save to apply.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleClearLogo() {
    startTransition(async () => {
      const res = await clearLogo();
      if (res.ok) {
        setLogoPath("");
        setLogoPreview(null);
        toast.success("Logo removed");
      } else {
        toast.error(res.error);
      }
    });
  }

  async function handleSubmit(formData: FormData) {
    formData.set("logo_storage_path", logoPath);
    startTransition(async () => {
      const res = await updateSettings(null, formData);
      if (res.ok) toast.success("Settings saved");
      else toast.error(res.error);
    });
  }

  return (
    <form action={handleSubmit} className="grid gap-6 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Company</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Company name" name="company_name" defaultValue={settings.company_name} />
          <Field label="Email" name="company_email" defaultValue={settings.company_email} type="email" />
          <Field label="Phone" name="company_phone" defaultValue={settings.company_phone} />
          <Field
            label="Address"
            name="company_address"
            defaultValue={settings.company_address}
            className="md:col-span-2"
          />

          <div className="md:col-span-2">
            <Label className="mb-2 block">Logo (appears on PDFs)</Label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoPreview}
                  alt="Logo"
                  className="h-16 w-16 object-contain rounded border bg-white"
                />
              ) : (
                <div className="h-16 w-16 rounded border bg-slate-50 flex items-center justify-center text-xs text-slate-400">
                  No logo
                </div>
              )}
              <div className="flex flex-col gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleLogoUpload(f);
                  }}
                  className="text-sm"
                />
                {logoPath && (
                  <button
                    type="button"
                    onClick={handleClearLogo}
                    className="text-xs text-slate-500 hover:text-rose-600 w-fit"
                  >
                    Remove logo
                  </button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quote defaults</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Field
            label="Default markup %"
            name="default_markup_percent"
            defaultValue={String(settings.default_markup_percent)}
            type="number"
            step="0.01"
          />
          <Field
            label="Default tax rate %"
            name="default_tax_rate_percent"
            defaultValue={String(settings.default_tax_rate_percent)}
            type="number"
            step="0.01"
          />
          <Field
            label="Default expiration (days)"
            name="default_quote_expiration_days"
            defaultValue={String(settings.default_quote_expiration_days)}
            type="number"
          />
          <div className="md:col-span-3">
            <Label htmlFor="default_quote_terms" className="mb-2 block">
              Default terms
            </Label>
            <Textarea
              id="default_quote_terms"
              name="default_quote_terms"
              defaultValue={settings.default_quote_terms}
              rows={4}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending || uploading}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  step,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  step?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={name} className="mb-2 block">
        {label}
      </Label>
      <Input id={name} name={name} type={type} step={step} defaultValue={defaultValue} />
    </div>
  );
}
