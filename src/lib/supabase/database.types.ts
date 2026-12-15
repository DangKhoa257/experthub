export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type BookingRow = {
  id: string;
  expert_id: string;
  service_id: string;
  slot_id: string;
  starts_at: string;
  ends_at: string;
  price_vnd: number;
  service_title: string;
  expert_name: string;
  expert_slug: string;
  created_at: string;
  status: "confirmed" | "cancelled" | "completed";
  payment_status: "simulated_paid" | "simulated_refunded";
};
type ReviewRow = {
  id: string;
  expert_id: string;
  rating: number;
  body: string;
  published: boolean;
  created_at: string;
};
type AvailableRow = {
  id: string | null;
  expert_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  duration_minutes: number | null;
};

export type Database = {
  public: {
    Tables: {
      bookings: {
        Row: BookingRow;
        Insert: Partial<BookingRow>;
        Update: Partial<BookingRow>;
        Relationships: [];
      };
      reviews: {
        Row: ReviewRow;
        Insert: Partial<ReviewRow>;
        Update: Partial<ReviewRow>;
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name_en: string;
          name_vi: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          name_en: string;
          name_vi: string;
          slug: string;
          sort_order: number;
        };
        Update: {
          id?: string;
          name_en?: string;
          name_vi?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      experts: {
        Row: {
          bio: string;
          category_id: string;
          display_name: string;
          experience_years: number;
          headline: string;
          id: string;
          is_demo: boolean;
          owner_id: string | null;
          published: boolean;
          skills: string[];
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          bio: string;
          category_id: string;
          display_name: string;
          experience_years: number;
          headline: string;
          id?: string;
          is_demo?: boolean;
          owner_id?: string | null;
          published?: boolean;
          skills: string[];
          slug: string;
        };
        Update: {
          bio?: string;
          category_id?: string;
          display_name?: string;
          experience_years?: number;
          headline?: string;
          id?: string;
          is_demo?: boolean;
          owner_id?: string | null;
          published?: boolean;
          skills?: string[];
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "experts_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string;
          id: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
        };
        Relationships: [];
      };
      services: {
        Row: {
          active: boolean;
          description: string;
          duration_minutes: number;
          expert_id: string;
          id: string;
          price_vnd: number;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          description: string;
          duration_minutes: number;
          expert_id: string;
          id?: string;
          price_vnd: number;
          title: string;
        };
        Update: {
          active?: boolean;
          description?: string;
          duration_minutes?: number;
          expert_id?: string;
          id?: string;
          price_vnd?: number;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "services_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "catalog_experts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "services_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "experts";
            referencedColumns: ["id"];
          },
        ];
      };
      slots: {
        Row: {
          active: boolean;
          ends_at: string;
          expert_id: string;
          id: string;
          starts_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          ends_at: string;
          expert_id: string;
          id?: string;
          starts_at: string;
        };
        Update: {
          active?: boolean;
          ends_at?: string;
          expert_id?: string;
          id?: string;
          starts_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "slots_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "catalog_experts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "slots_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "experts";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          role?: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      available_slots: { Row: AvailableRow; Relationships: [] };
      catalog_open_durations: {
        Row: {
          expert_id: string | null;
          duration_minutes: number | null;
          first_open: string | null;
        };
        Relationships: [];
      };
      catalog_experts: {
        Row: {
          bio: string;
          category_slug: string;
          display_name: string;
          experience_years: number;
          headline: string;
          id: string;
          is_demo: boolean;
          skills: string[];
          slug: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      reserve_booking: {
        Args: { p_service: string; p_slot: string; p_key: string };
        Returns: string;
      };
      cancel_booking: { Args: { p_booking: string }; Returns: undefined };
      complete_booking: { Args: { p_booking: string }; Returns: undefined };
      review_booking: {
        Args: { p_booking: string; p_rating: number; p_body: string };
        Returns: undefined;
      };
      booking_actions: { Args: { p_booking: string }; Returns: string[] };
    };
    Enums: {
      app_role: "customer" | "expert" | "admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["customer", "expert", "admin"],
    },
  },
} as const;
