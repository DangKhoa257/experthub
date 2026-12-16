export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      booking_messages: {
        Row: {
          body: string;
          booking_id: string;
          created_at: string;
          id: string;
          read_at: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          booking_id: string;
          created_at?: string;
          id: string;
          read_at?: string | null;
          sender_id: string;
        };
        Update: {
          body?: string;
          booking_id?: string;
          created_at?: string;
          id?: string;
          read_at?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "booking_messages_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "booking_threads";
            referencedColumns: ["booking_id"];
          },
        ];
      };
      booking_threads: {
        Row: {
          booking_id: string;
          expert_user_id: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          expert_user_id: string;
        };
        Update: {
          booking_id?: string;
          expert_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "booking_threads_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: true;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      bookings: {
        Row: {
          created_at: string;
          customer_id: string;
          ends_at: string;
          expert_id: string;
          expert_name: string;
          expert_slug: string;
          id: string;
          idempotency_key: string;
          payment_status: Database["public"]["Enums"]["simulated_payment_status"];
          price_vnd: number;
          service_id: string;
          service_title: string;
          slot_id: string;
          starts_at: string;
          status: Database["public"]["Enums"]["booking_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          customer_id: string;
          ends_at: string;
          expert_id: string;
          expert_name: string;
          expert_slug: string;
          id?: string;
          idempotency_key: string;
          payment_status?: Database["public"]["Enums"]["simulated_payment_status"];
          price_vnd: number;
          service_id: string;
          service_title: string;
          slot_id: string;
          starts_at: string;
          status?: Database["public"]["Enums"]["booking_status"];
        };
        Update: {
          created_at?: string;
          customer_id?: string;
          ends_at?: string;
          expert_id?: string;
          expert_name?: string;
          expert_slug?: string;
          id?: string;
          idempotency_key?: string;
          payment_status?: Database["public"]["Enums"]["simulated_payment_status"];
          price_vnd?: number;
          service_id?: string;
          service_title?: string;
          slot_id?: string;
          starts_at?: string;
          status?: Database["public"]["Enums"]["booking_status"];
        };
        Relationships: [
          {
            foreignKeyName: "bookings_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "catalog_experts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "experts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_slot_id_fkey";
            columns: ["slot_id"];
            isOneToOne: false;
            referencedRelation: "available_slots";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_slot_id_fkey";
            columns: ["slot_id"];
            isOneToOne: false;
            referencedRelation: "slots";
            referencedColumns: ["id"];
          },
        ];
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
      engagement_notifications: {
        Row: {
          booking_id: string;
          created_at: string;
          event_id: string;
          event_kind: string;
          id: string;
          read_at: string | null;
          recipient_id: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          created_at?: string;
          event_id: string;
          event_kind: string;
          id?: string;
          read_at?: string | null;
          recipient_id: string;
        };
        Update: {
          booking_id?: string;
          created_at?: string;
          event_id?: string;
          event_kind?: string;
          id?: string;
          read_at?: string | null;
          recipient_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "engagement_notifications_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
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
      favorite_experts: {
        Row: {
          created_at: string;
          expert_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expert_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          expert_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorite_experts_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "catalog_experts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorite_experts_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "experts";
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
      reviews: {
        Row: {
          body: string;
          booking_id: string;
          created_at: string;
          customer_id: string;
          expert_id: string;
          id: string;
          published: boolean;
          rating: number;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          booking_id: string;
          created_at?: string;
          customer_id: string;
          expert_id: string;
          id?: string;
          published?: boolean;
          rating: number;
        };
        Update: {
          body?: string;
          booking_id?: string;
          created_at?: string;
          customer_id?: string;
          expert_id?: string;
          id?: string;
          published?: boolean;
          rating?: number;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: true;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "catalog_experts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "experts";
            referencedColumns: ["id"];
          },
        ];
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
      available_slots: {
        Row: {
          duration_minutes: number | null;
          ends_at: string;
          expert_id: string;
          id: string;
          starts_at: string;
        };
        ComputedFields: never;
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
      catalog_open_durations: {
        Row: {
          duration_minutes: number | null;
          expert_id: string;
          first_open: string | null;
        };
        ComputedFields: never;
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
    };
    Functions: {
      admin_dashboard: { Args: { p_expert_page: number; p_review_page: number }; Returns: Json };
      admin_set_expert_publication: {
        Args: { p_id: string; p_published: boolean };
        Returns: undefined;
      };
      admin_set_review_publication: {
        Args: { p_id: string; p_published: boolean };
        Returns: undefined;
      };
      booking_actions: { Args: { p_booking: string }; Returns: string[] };
      cancel_booking: { Args: { p_booking: string }; Returns: undefined };
      complete_booking: { Args: { p_booking: string }; Returns: undefined };
      engagement_inbox: {
        Args: { p_booking?: string; p_offset?: number; p_search?: string };
        Returns: {
          booking_id: string;
          can_message: boolean;
          last_at: string;
          preview: string;
          service_title: string;
          starts_at: string;
          title: string;
          unread: number;
        }[];
      };
      my_expert_id: { Args: Record<PropertyKey, never>; Returns: string };
      read_booking_messages: { Args: { p_booking: string; p_through: string }; Returns: undefined };
      read_engagement_notifications: { Args: { p_id?: string }; Returns: undefined };
      reserve_booking: {
        Args: { p_key: string; p_service: string; p_slot: string };
        Returns: string;
      };
      review_booking: {
        Args: { p_body: string; p_booking: string; p_rating: number };
        Returns: undefined;
      };
      send_booking_message: {
        Args: { p_body: string; p_booking: string; p_id: string };
        Returns: string;
      };
      set_favorite_expert: { Args: { p_expert: string; p_saved: boolean }; Returns: boolean };
      score_expert_embeddings: {
        Args: { p_experts: string[]; p_model: string; p_query: string };
        Returns: {
          content_hash: string;
          expert_id: string;
          similarity: number;
        }[];
      };
    };
    Enums: {
      app_role: "customer" | "expert" | "admin";
      booking_status: "confirmed" | "cancelled" | "completed";
      simulated_payment_status: "simulated_paid" | "simulated_refunded";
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
      booking_status: ["confirmed", "cancelled", "completed"],
      simulated_payment_status: ["simulated_paid", "simulated_refunded"],
    },
  },
} as const;
