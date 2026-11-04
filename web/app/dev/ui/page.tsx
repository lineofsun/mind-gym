import type { Metadata } from "next";
import { ComponentGallery } from "./gallery";

export const metadata: Metadata = {
  title: "UI 갤러리 | MIND GYM",
  robots: { index: false, follow: false },
};

export default function UiGalleryPage() {
  return <ComponentGallery />;
}
