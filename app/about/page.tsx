import { getSettings } from "@/lib/data";
import AboutView from "@/components/about-view";

export const revalidate = 10;

export const metadata = {
  title: "Об авторе",
};

export default async function AboutPage() {
  const settings = await getSettings();
  return <AboutView settings={settings} />;
}
