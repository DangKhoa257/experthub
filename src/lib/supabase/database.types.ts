type Category = { id: string; slug: string; name_vi: string; name_en: string; sort_order: number };
type Expert = {
  id: string;
  owner_id: string | null;
  slug: string;
  display_name: string;
  headline: string;
  bio: string;
  experience_years: number;
  category_id: string;
  skills: string[];
  published: boolean;
  is_demo: boolean;
};
type Service = {
  id: string;
  expert_id: string;
  title: string;
  description: string;
  duration_minutes: number;
  price_vnd: number;
  active: boolean;
};
type Slot = { id: string; expert_id: string; starts_at: string; ends_at: string; active: boolean };
type Profile = { id: string; display_name: string; created_at: string };
type Role = "customer" | "expert" | "admin";
type Table<Row, Optional extends keyof Row = never> = {
  Row: Row;
  Insert: Omit<Row, Optional> & Partial<Pick<Row, Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};
type Catalog = Omit<Expert, "owner_id" | "category_id" | "published"> & { category_slug: string };

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, "display_name" | "created_at">;
      user_roles: Table<{ user_id: string; role: Role }, "role">;
      categories: Table<Category, "id">;
      experts: Table<Expert, "id" | "owner_id" | "published" | "is_demo">;
      services: Table<Service, "id" | "active">;
      slots: Table<Slot, "id" | "active">;
    };
    Views: {
      catalog_experts: { Row: { [Key in keyof Catalog]: Catalog[Key] | null }; Relationships: [] };
    };
    Functions: Record<never, never>;
    Enums: { app_role: Role };
    CompositeTypes: Record<never, never>;
  };
};
