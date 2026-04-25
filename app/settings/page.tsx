import { getSettings } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const logoPublicUrl = settings.logo_storage_path
    ? `${supabaseUrl}/storage/v1/object/public/logos/${settings.logo_storage_path}`
    : null;

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Company info, defaults applied to new quotes, and the logo used on PDFs."
      />
      <SettingsForm settings={settings} logoPublicUrl={logoPublicUrl} />
    </div>
  );
}
