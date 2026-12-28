export interface Category {
  id: number;
  title: string;
  slug: string;
  paragraphText: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface CategoryFormDialogProps {
  category: Category | null
  /** Where a new category goes in the list: after all the others. */
  nextSortOrder: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

export interface Photo {
  id: number;
  categoryId: number;
  storageBaseName: string;
  thumbnailUrl: string;
  fullUrl: string;
  /** Screen-reader description. Should always be populated. */
  altText: string;
  /** Optional visible copy shown with the enlarged image only. */
  caption: string | null;
  sortOrder: number;
  sequenceNumber: number;
  isFeatured: boolean;
  /** DateTimeOffset on the server; an ISO 8601 string over the wire. */
  uploadedAt: string;
}

/** Body shape for PUT /api/photos/reorder and PUT /api/categories/reorder. */
export interface ReorderItem {
  id: number;
  sortOrder: number;
}

export interface PhotoCardProps {
  photo: Photo
  /**
   * Persists altText / caption / isFeatured. Called with the whole photo.
   * Resolves when the save lands and rejects if it fails, so the card can
   * show its own "Saved" confirmation -- pass mutateAsync, not mutate.
   */
  onSave: (photo: Photo) => Promise<unknown>
  onRequestDelete: (photo: Photo) => void
}

export interface ContactSubmission {
  id: number;
  name: string;
  email: string;
  /** Null for messages sent before the form asked for it. */
  phone: string | null;
  message: string;
  /** The path the enquiry was sent from, e.g. "/retaining-walls". */
  sourcePage: string;
  /** DateTimeOffset on the server; an ISO 8601 string over the wire. */
  submittedAt: string;
}

/** Owner-editable text and contact details. Blank fields are left off the site. */
export interface SiteSettings {
  heroHeadline: string;
  heroText: string;
  /** Null means "use the first featured photo". */
  heroPhotoId: number | null;
  aboutText: string;
  /** Null means "use the photo built into the site". Changed separately from the rest. */
  portraitUrl: string | null;
  phone: string;
  email: string;
  hours: string;
  street: string;
  city: string;
  state: string;
  zip: string;
}
