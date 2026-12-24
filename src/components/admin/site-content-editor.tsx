"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  Layers,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LibraryLogo } from "@/components/library-logo";
import { buildGoogleMapsUrls } from "@/lib/library-config";
import type {
  FacilityIconKey,
  MembershipPlan,
  SiteContent,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type EditorTab =
  | "brand"
  | "hero"
  | "about"
  | "facilities"
  | "plans"
  | "contact"
  | "account";

const TABS: { id: EditorTab; label: string; icon: typeof Sparkles }[] = [
  { id: "brand", label: "Brand & Logo", icon: BookOpen },
  { id: "hero", label: "Hero Section", icon: Sparkles },
  { id: "about", label: "About & Hours", icon: Clock },
  { id: "facilities", label: "Facilities", icon: Layers },
  { id: "plans", label: "Membership Plans", icon: CreditCard },
  { id: "contact", label: "Contact & Maps", icon: MapPin },
  { id: "account", label: "Account", icon: KeyRound },
];

const FACILITY_ICON_OPTIONS: { value: FacilityIconKey; label: string }[] = [
  { value: "wifi", label: "Wi-Fi" },
  { value: "ac", label: "Air Conditioning" },
  { value: "seating", label: "Ergonomic Seating" },
  { value: "peaceful", label: "Silent Zone" },
  { value: "charging", label: "Power & Charging" },
  { value: "lockers", label: "Lockers" },
  { value: "water", label: "Water & Refreshments" },
  { value: "security", label: "CCTV & Biometric" },
  { value: "book", label: "Books & Study" },
  { value: "clock", label: "24/7 / Hours" },
];

function readImageAsDataUrl(file: File, maxDimension: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.onload = () => {
      const result = String(reader.result || "");
      const img = new window.Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(mime, 0.86));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function SiteContentEditor({
  initialContent,
  initialPlans,
  adminEmail = "",
  publicSiteUrl = "/",
}: {
  initialContent: SiteContent;
  initialPlans: MembershipPlan[];
  adminEmail?: string;
  publicSiteUrl?: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EditorTab>("brand");
  const [content, setContent] = useState<SiteContent>(initialContent);
  const [plans, setPlans] = useState<MembershipPlan[]>(initialPlans);
  const [saving, setSaving] = useState(false);
  const [accountEmail, setAccountEmail] = useState(adminEmail);
  const [accountPassword, setAccountPassword] = useState("");
  const [accountConfirm, setAccountConfirm] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  async function handleDeleteCurrentAccount() {
    try {
      setDeletingAccount(true);
      setMessage(null);
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete account.");
      }
      router.push("/admin/login");
      router.refresh();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete account.",
      });
    } finally {
      setDeletingAccount(false);
    }
  }

  async function handleAccountUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (accountPassword && accountPassword.length < 6) {
      setMessage({ type: "error", text: "Password must be at least 6 characters." });
      return;
    }
    if (accountPassword && accountPassword !== accountConfirm) {
      setMessage({ type: "error", text: "New passwords do not match." });
      return;
    }
    try {
      setSavingAccount(true);
      const res = await fetch("/api/auth/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: accountEmail,
          password: accountPassword || undefined,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        email?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Failed to update account.");
      }
      if (json.email) setAccountEmail(json.email);
      setAccountPassword("");
      setAccountConfirm("");
      setMessage({
        type: "success",
        text: json.message || "Account updated successfully.",
      });
      router.refresh();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update account.",
      });
    } finally {
      setSavingAccount(false);
    }
  }

  async function handleImageUpload(
    file: File | undefined,
    maxDimension: number,
    onDone: (dataUrl: string) => void
  ) {
    if (!file) return;
    try {
      setMessage(null);
      const dataUrl = await readImageAsDataUrl(file, maxDimension);
      onDone(dataUrl);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Could not process image.",
      });
    }
  }

  async function handleSaveAll() {
    try {
      setSaving(true);
      setMessage(null);

      const [contentRes, plansRes] = await Promise.all([
        fetch("/api/admin/site-content", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        }),
        fetch("/api/admin/plans", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plans }),
        }),
      ]);

      const contentJson = await contentRes.json();
      const plansJson = await plansRes.json();

      if (!contentRes.ok) {
        throw new Error(contentJson.error || "Failed to save homepage content.");
      }
      if (!plansRes.ok) {
        throw new Error(plansJson.error || "Failed to save membership plans.");
      }

      if (contentJson.content) setContent(contentJson.content);
      if (plansJson.plans) setPlans(plansJson.plans);

      setMessage({
        type: "success",
        text: "All homepage changes and membership plans saved.",
      });
      router.refresh();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Save Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#e5e2da] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Homepage & Content Editor
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Edit your logo, hero image, opening hours, About Us, facilities, plans, and
            Google Maps location.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" asChild className="flex-1 sm:flex-initial">
            <a href={publicSiteUrl} target="_blank" rel="noopener noreferrer">
              Preview Site
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
          <Button
            onClick={() => void handleSaveAll()}
            disabled={saving}
            className="flex-1 sm:flex-initial"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save All Changes"}
          </Button>
        </div>
      </div>

      {message && (
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium",
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer sm:text-sm",
                active
                  ? "border-teal-700 bg-teal-700 text-white shadow-xs"
                  : "border-[#e5e2da] bg-white text-slate-600 hover:border-teal-300 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: BRAND & LOGO */}
      {activeTab === "brand" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-teal-700" />
              Library Brand & Logo
            </CardTitle>
            <CardDescription>
              Customize the library name, subtitle, and navbar/footer logo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-4 sm:p-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Live Logo Preview
              </p>
              <LibraryLogo
                name={content.brand.name}
                subtitle={content.brand.subtitle}
                logoUrl={content.brand.logoUrl}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="brand-name">Library Name</Label>
                <Input
                  id="brand-name"
                  value={content.brand.name}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, name: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand-short">Short Name</Label>
                <Input
                  id="brand-short"
                  value={content.brand.shortName}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, shortName: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand-subtitle">Logo Subtitle</Label>
                <Input
                  id="brand-subtitle"
                  value={content.brand.subtitle}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, subtitle: e.target.value },
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-3">
              <Label htmlFor="brand-logo-url">Custom Logo Image (URL or Upload)</Label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Input
                  id="brand-logo-url"
                  placeholder="https://... or upload an image file"
                  value={content.brand.logoUrl}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, logoUrl: e.target.value },
                    }))
                  }
                />
                <div className="flex gap-2">
                  <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#dedad0] bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 whitespace-nowrap">
                    <Upload className="h-4 w-4 text-teal-700" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e.target.files?.[0], 256, (url) =>
                          setContent((prev) => ({
                            ...prev,
                            brand: { ...prev.brand, logoUrl: url },
                          }))
                        )
                      }
                    />
                  </label>
                  {content.brand.logoUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setContent((prev) => ({
                          ...prev,
                          brand: { ...prev.brand, logoUrl: "" },
                        }))
                      }
                    >
                      <RotateCcw className="h-4 w-4" />
                      Reset
                    </Button>
                  )}
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Leave blank to use the default book icon. Square PNG or JPG images work
                best.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: HERO SECTION */}
      {activeTab === "hero" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-teal-700" />
              Hero Section & Banner Image
            </CardTitle>
            <CardDescription>
              Edit the main homepage headline, description, highlight pills, and hero
              photo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="hero-tagline">Top Tagline Pill</Label>
              <Input
                id="hero-tagline"
                value={content.hero.tagline}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, tagline: e.target.value },
                  }))
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="hero-prefix">Headline Prefix</Label>
                <Input
                  id="hero-prefix"
                  value={content.hero.titlePrefix}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, titlePrefix: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hero-highlight">Highlighted Phrase (Teal)</Label>
                <Input
                  id="hero-highlight"
                  value={content.hero.titleHighlight}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, titleHighlight: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hero-suffix">Headline Suffix</Label>
                <Input
                  id="hero-suffix"
                  value={content.hero.titleSuffix}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, titleSuffix: e.target.value },
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hero-desc">Hero Description</Label>
              <textarea
                id="hero-desc"
                rows={3}
                value={content.hero.description}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, description: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div className="space-y-4 rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label>Hero Banner Photos (Horizontal Slider)</Label>
                  <p className="text-xs text-slate-500">
                    Add multiple photos to display as an auto-sliding horizontal carousel in the hero section.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white transition hover:bg-teal-800 whitespace-nowrap">
                    <Plus className="h-3.5 w-3.5" />
                    Upload & Add Slide
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        void handleImageUpload(file, 1280, (url) =>
                          setContent((prev) => {
                            const current =
                              prev.hero.images && prev.hero.images.length > 0
                                ? prev.hero.images
                                : [prev.hero.imageUrl || "/images/hero-library.jpg"];
                            const next = [...current, url];
                            return {
                              ...prev,
                              hero: {
                                ...prev.hero,
                                imageUrl: next[0],
                                images: next,
                              },
                            };
                          })
                        );
                      }}
                    />
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setContent((prev) => {
                        const current =
                          prev.hero.images && prev.hero.images.length > 0
                            ? prev.hero.images
                            : [prev.hero.imageUrl || "/images/hero-library.jpg"];
                        const next = [...current, "/images/hero-library.jpg"];
                        return {
                          ...prev,
                          hero: { ...prev.hero, imageUrl: next[0], images: next },
                        };
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add URL Slide
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {(content.hero.images && content.hero.images.length > 0
                  ? content.hero.images
                  : [content.hero.imageUrl || "/images/hero-library.jpg"]
                ).map((slideUrl, idx, arr) => (
                  <div
                    key={idx}
                    className="space-y-2.5 rounded-xl border border-[#e5e2da] bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                        Slide #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setContent((prev) => {
                              const next = [...arr];
                              next[idx] = "/images/hero-library.jpg";
                              return {
                                ...prev,
                                hero: {
                                  ...prev.hero,
                                  imageUrl: next[0],
                                  images: next,
                                },
                              };
                            })
                          }
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Default
                        </Button>
                        {arr.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setContent((prev) => {
                                const next = arr.filter((_, i) => i !== idx);
                                return {
                                  ...prev,
                                  hero: {
                                    ...prev.hero,
                                    imageUrl: next[0] || "/images/hero-library.jpg",
                                    images: next,
                                  },
                                };
                              })
                            }
                          >
                            <Trash2 className="h-4 w-4 text-rose-600" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="aspect-[16/9] overflow-hidden rounded-lg border border-[#e5e2da] bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={slideUrl || "/images/hero-library.jpg"}
                        alt={`Hero slide ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Input
                        value={slideUrl}
                        placeholder="/images/hero-library.jpg or https://..."
                        onChange={(e) =>
                          setContent((prev) => {
                            const next = [...arr];
                            next[idx] = e.target.value;
                            return {
                              ...prev,
                              hero: {
                                ...prev.hero,
                                imageUrl: next[0] || "/images/hero-library.jpg",
                                images: next,
                              },
                            };
                          })
                        }
                      />
                      <label className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#dedad0] bg-[#faf9f6] px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
                        <Upload className="h-3.5 w-3.5 text-teal-700" />
                        Change
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            void handleImageUpload(file, 1280, (url) =>
                              setContent((prev) => {
                                const next = [...arr];
                                next[idx] = url;
                                return {
                                  ...prev,
                                  hero: {
                                    ...prev.hero,
                                    imageUrl: next[0],
                                    images: next,
                                  },
                                };
                              })
                            );
                          }}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="hero-caption">Image Bottom Caption</Label>
                <Input
                  id="hero-caption"
                  value={content.hero.imageCaption}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, imageCaption: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hero-location">Image Location Label</Label>
                <Input
                  id="hero-location"
                  value={content.hero.imageLocationLabel}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, imageLocationLabel: e.target.value },
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label>Hero Quick Highlights (Pills)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setContent((prev) => ({
                      ...prev,
                      hero: {
                        ...prev.hero,
                        highlights: [...prev.hero.highlights, "New Highlight"],
                      },
                    }))
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Pill
                </Button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {content.hero.highlights.map((pill, idx) => (
                  <div key={idx} className="flex gap-1.5">
                    <Input
                      value={pill}
                      onChange={(e) =>
                        setContent((prev) => {
                          const next = [...prev.hero.highlights];
                          next[idx] = e.target.value;
                          return { ...prev, hero: { ...prev.hero, highlights: next } };
                        })
                      }
                    />
                    {content.hero.highlights.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setContent((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              highlights: prev.hero.highlights.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: ABOUT & HOURS */}
      {activeTab === "about" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>About Us Section</CardTitle>
              <CardDescription>
                Edit the About Us story and key highlight stats.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Eyebrow Label</Label>
                  <Input
                    value={content.about.eyebrow}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        about: { ...prev.about, eyebrow: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Section Title</Label>
                  <Input
                    value={content.about.title}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        about: { ...prev.about, title: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>About Description</Label>
                <textarea
                  rows={4}
                  value={content.about.description}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      about: { ...prev.about, description: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div className="space-y-2.5">
                <Label>Key Stats (3 Boxes)</Label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {content.about.stats.map((stat, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-[#e5e2da] bg-[#faf9f6] p-3"
                    >
                      <Input
                        placeholder="Value (e.g. 17 hrs)"
                        value={stat.value}
                        onChange={(e) =>
                          setContent((prev) => {
                            const next = prev.about.stats.map((s, i) =>
                              i === idx ? { ...s, value: e.target.value } : s
                            );
                            return { ...prev, about: { ...prev.about, stats: next } };
                          })
                        }
                      />
                      <Input
                        placeholder="Label"
                        value={stat.label}
                        onChange={(e) =>
                          setContent((prev) => {
                            const next = prev.about.stats.map((s, i) =>
                              i === idx ? { ...s, label: e.target.value } : s
                            );
                            return { ...prev, about: { ...prev.about, stats: next } };
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Library Opening & Closing Hours</CardTitle>
                  <CardDescription>
                    Add, update, or remove daily schedule rows shown on the homepage.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setContent((prev) => ({
                      ...prev,
                      about: {
                        ...prev.about,
                        hours: [
                          ...prev.about.hours,
                          { days: "Special / Exam Hours", time: "6:00 AM – 11:00 PM" },
                        ],
                      },
                    }))
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add Schedule Row
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Hours Card Title</Label>
                <Input
                  value={content.about.hoursTitle}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      about: { ...prev.about, hoursTitle: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="space-y-3">
                {content.about.hours.map((slot, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2.5 rounded-xl border border-[#e5e2da] bg-[#faf9f6] p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-center"
                  >
                    <Input
                      placeholder="Days (e.g. Monday – Saturday)"
                      value={slot.days}
                      onChange={(e) =>
                        setContent((prev) => {
                          const next = prev.about.hours.map((h, i) =>
                            i === idx ? { ...h, days: e.target.value } : h
                          );
                          return { ...prev, about: { ...prev.about, hours: next } };
                        })
                      }
                    />
                    <Input
                      placeholder="Time (e.g. 6:00 AM – 11:00 PM)"
                      value={slot.time}
                      onChange={(e) =>
                        setContent((prev) => {
                          const next = prev.about.hours.map((h, i) =>
                            i === idx ? { ...h, time: e.target.value } : h
                          );
                          return { ...prev, about: { ...prev.about, hours: next } };
                        })
                      }
                    />
                    {content.about.hours.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setContent((prev) => ({
                            ...prev,
                            about: {
                              ...prev.about,
                              hours: prev.about.hours.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label>Hours Footer Note</Label>
                <Input
                  value={content.about.hoursNote}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      about: { ...prev.about, hoursNote: e.target.value },
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: FACILITIES */}
      {activeTab === "facilities" && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Facilities & Amenities</CardTitle>
                <CardDescription>
                  Edit the Facilities section heading and individual amenity cards.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setContent((prev) => ({
                    ...prev,
                    facilities: {
                      ...prev.facilities,
                      items: [
                        ...prev.facilities.items,
                        {
                          id: `facility-${Date.now()}`,
                          icon: "book",
                          title: "New Facility",
                          description: "Describe this amenity for students.",
                        },
                      ],
                    },
                  }))
                }
              >
                <Plus className="h-4 w-4" />
                Add Facility
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Eyebrow Label</Label>
                <Input
                  value={content.facilities.eyebrow}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      facilities: { ...prev.facilities, eyebrow: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Section Title</Label>
                <Input
                  value={content.facilities.title}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      facilities: { ...prev.facilities, title: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Section Subtitle</Label>
              <Input
                value={content.facilities.subtitle}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    facilities: { ...prev.facilities, subtitle: e.target.value },
                  }))
                }
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {content.facilities.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="space-y-3 rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                      Facility #{idx + 1}
                    </span>
                    {content.facilities.items.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setContent((prev) => ({
                            ...prev,
                            facilities: {
                              ...prev.facilities,
                              items: prev.facilities.items.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Icon</Label>
                      <select
                        value={item.icon}
                        onChange={(e) =>
                          setContent((prev) => {
                            const next = prev.facilities.items.map((f, i) =>
                              i === idx
                                ? { ...f, icon: e.target.value as FacilityIconKey }
                                : f
                            );
                            return {
                              ...prev,
                              facilities: { ...prev.facilities, items: next },
                            };
                          })
                        }
                        className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                      >
                        {FACILITY_ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Title</Label>
                      <Input
                        value={item.title}
                        onChange={(e) =>
                          setContent((prev) => {
                            const next = prev.facilities.items.map((f, i) =>
                              i === idx ? { ...f, title: e.target.value } : f
                            );
                            return {
                              ...prev,
                              facilities: { ...prev.facilities, items: next },
                            };
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Description</Label>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) =>
                        setContent((prev) => {
                          const next = prev.facilities.items.map((f, i) =>
                            i === idx ? { ...f, description: e.target.value } : f
                          );
                          return {
                            ...prev,
                            facilities: { ...prev.facilities, items: next },
                          };
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 5: MEMBERSHIP PLANS */}
      {activeTab === "plans" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Plans Section Heading</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Eyebrow</Label>
                <Input
                  value={content.plansSection.eyebrow}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      plansSection: { ...prev.plansSection, eyebrow: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={content.plansSection.title}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      plansSection: { ...prev.plansSection, title: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Subtitle</Label>
                <Input
                  value={content.plansSection.subtitle}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      plansSection: { ...prev.plansSection, subtitle: e.target.value },
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-slate-900">
              Membership Plans ({plans.length})
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setPlans((prev) => [
                  ...prev,
                  {
                    id: `plan-${Date.now()}`,
                    name: "New Membership Plan",
                    badge: "",
                    price: 1200,
                    period: "month",
                    hours: "8 Hours Daily",
                    description: "Describe who this plan is ideal for.",
                    features: ["Dedicated seat", "High-speed Wi-Fi"],
                    highlighted: false,
                  },
                ])
              }
            >
              <Plus className="h-4 w-4" />
              Add Plan
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {plans.map((plan, idx) => (
              <Card
                key={plan.id}
                className={plan.highlighted ? "border-teal-600 ring-1 ring-teal-600" : ""}
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                  <CardTitle className="text-base">
                    Plan #{idx + 1}: {plan.name || "Untitled"}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(plan.highlighted)}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, highlighted: e.target.checked } : p
                            )
                          )
                        }
                        className="h-4 w-4 accent-teal-700"
                      />
                      Highlight
                    </label>
                    {plans.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setPlans((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Plan Name</Label>
                      <Input
                        value={plan.name}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, name: e.target.value } : p
                            )
                          )
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Badge (Optional)</Label>
                      <Input
                        placeholder="e.g. Most Popular"
                        value={plan.badge || ""}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, badge: e.target.value } : p
                            )
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label>Price (₹)</Label>
                      <Input
                        type="number"
                        min={1}
                        value={plan.price}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, price: Number(e.target.value) } : p
                            )
                          )
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Period</Label>
                      <Input
                        value={plan.period}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, period: e.target.value } : p
                            )
                          )
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Shift / Hours</Label>
                      <Input
                        value={plan.hours}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, hours: e.target.value } : p
                            )
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Description</Label>
                    <textarea
                      rows={2}
                      value={plan.description}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((p, i) =>
                            i === idx ? { ...p, description: e.target.value } : p
                          )
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Included Features</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setPlans((prev) =>
                            prev.map((p, i) =>
                              i === idx
                                ? { ...p, features: [...p.features, "New feature"] }
                                : p
                            )
                          )
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Feature
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {plan.features.map((feat, fIdx) => (
                        <div key={fIdx} className="flex gap-1.5">
                          <Input
                            value={feat}
                            onChange={(e) =>
                              setPlans((prev) =>
                                prev.map((p, i) => {
                                  if (i !== idx) return p;
                                  const next = [...p.features];
                                  next[fIdx] = e.target.value;
                                  return { ...p, features: next };
                                })
                              )
                            }
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setPlans((prev) =>
                                prev.map((p, i) =>
                                  i === idx
                                    ? {
                                        ...p,
                                        features: p.features.filter(
                                          (_, fi) => fi !== fIdx
                                        ),
                                      }
                                    : p
                                )
                              )
                            }
                          >
                            <Trash2 className="h-4 w-4 text-rose-600" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: CONTACT & GOOGLE MAPS */}
      {activeTab === "contact" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>
                Update your address, phone number, WhatsApp enquiry number, and email.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Eyebrow</Label>
                  <Input
                    value={content.contact.eyebrow}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, eyebrow: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Section Title</Label>
                  <Input
                    value={content.contact.title}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, title: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Subtitle</Label>
                <Input
                  value={content.contact.subtitle}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, subtitle: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Library Address</Label>
                <textarea
                  rows={2}
                  value={content.contact.address}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, address: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <Label>Phone Display</Label>
                  <Input
                    value={content.contact.phoneDisplay}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, phoneDisplay: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Link (tel:...)</Label>
                  <Input
                    value={content.contact.phoneHref}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, phoneHref: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>WhatsApp Number (digits)</Label>
                  <Input
                    value={content.contact.whatsappNumber}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, whatsappNumber: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    value={content.contact.email}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, email: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-teal-700" />
                    Google Maps Location
                  </CardTitle>
                  <CardDescription>
                    Paste a custom Google Maps embed URL or generate it automatically from
                    your address.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const urls = buildGoogleMapsUrls(content.contact.address);
                    setContent((prev) => ({
                      ...prev,
                      contact: {
                        ...prev.contact,
                        mapEmbedUrl: urls.mapEmbedUrl,
                        mapDirectUrl: urls.mapDirectUrl,
                      },
                    }));
                  }}
                >
                  Generate Map from Address
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Google Maps Embed URL (iframe src)</Label>
                  <Input
                    value={content.contact.mapEmbedUrl}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, mapEmbedUrl: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Open in Google Maps Link</Label>
                  <Input
                    value={content.contact.mapDirectUrl}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, mapDirectUrl: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Map Bottom Caption</Label>
                <Input
                  value={content.contact.mapCaption}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, mapCaption: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-1.5">
                <iframe
                  title="Google Maps Preview"
                  src={content.contact.mapEmbedUrl}
                  className="h-64 w-full rounded-xl border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Footer & Social Links</CardTitle>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setContent((prev) => ({
                      ...prev,
                      contact: {
                        ...prev.contact,
                        socials: [
                          ...prev.contact.socials,
                          { label: "Instagram", href: "https://instagram.com" },
                        ],
                      },
                    }))
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add Social Link
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Footer Tagline</Label>
                <Input
                  value={content.contact.footerTagline}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, footerTagline: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="space-y-2.5">
                {content.contact.socials.map((social, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2.5 rounded-xl border border-[#e5e2da] bg-[#faf9f6] p-3 sm:grid-cols-[1fr_2fr_auto] sm:items-center"
                  >
                    <Input
                      placeholder="Platform (e.g. Instagram)"
                      value={social.label}
                      onChange={(e) =>
                        setContent((prev) => {
                          const next = prev.contact.socials.map((s, i) =>
                            i === idx ? { ...s, label: e.target.value } : s
                          );
                          return { ...prev, contact: { ...prev.contact, socials: next } };
                        })
                      }
                    />
                    <Input
                      placeholder="https://..."
                      value={social.href}
                      onChange={(e) =>
                        setContent((prev) => {
                          const next = prev.contact.socials.map((s, i) =>
                            i === idx ? { ...s, href: e.target.value } : s
                          );
                          return { ...prev, contact: { ...prev.contact, socials: next } };
                        })
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setContent((prev) => ({
                          ...prev,
                          contact: {
                            ...prev.contact,
                            socials: prev.contact.socials.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                    >
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 7: ACCOUNT (EMAIL & PASSWORD) */}
      {activeTab === "account" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-teal-700" />
                Account Email & Password
              </CardTitle>
              <CardDescription>
                Update your login email or password. Your seats, members, payments, and
                homepage settings belong exclusively to your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAccountUpdate} className="max-w-md space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="account-email">Login Email</Label>
                  <Input
                    id="account-email"
                    type="email"
                    required
                    value={accountEmail}
                    onChange={(e) => setAccountEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="account-password">
                    New Password (leave blank to keep current)
                  </Label>
                  <Input
                    id="account-password"
                    type="password"
                    minLength={6}
                    value={accountPassword}
                    onChange={(e) => setAccountPassword(e.target.value)}
                    placeholder="At least 6 characters"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="account-confirm">Confirm New Password</Label>
                  <Input
                    id="account-confirm"
                    type="password"
                    minLength={6}
                    value={accountConfirm}
                    onChange={(e) => setAccountConfirm(e.target.value)}
                    placeholder="Re-enter new password"
                  />
                </div>
                <Button type="submit" disabled={savingAccount}>
                  <Save className="h-4 w-4" />
                  {savingAccount ? "Updating..." : "Update Email & Password"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-rose-200 bg-rose-50/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-rose-700">
                <Trash2 className="h-5 w-5" />
                Delete Account
              </CardTitle>
              <CardDescription>
                Permanently remove your email account and all seats, members, payments,
                and homepage settings belonging to it.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={confirmDeleteAccount}
                  onChange={(e) => setConfirmDeleteAccount(e.target.checked)}
                  className="h-4 w-4 accent-rose-600"
                />
                I understand this permanently deletes my account and all its data
              </label>
              <Button
                type="button"
                variant="destructive"
                disabled={!confirmDeleteAccount || deletingAccount}
                onClick={() => void handleDeleteCurrentAccount()}
              >
                <Trash2 className="h-4 w-4" />
                {deletingAccount ? "Deleting Account..." : "Permanently Delete Account"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
