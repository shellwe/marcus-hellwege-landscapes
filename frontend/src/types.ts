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
  open: boolean
  onOpenChange: (open: boolean) => void
}
