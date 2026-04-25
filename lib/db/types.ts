export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          entity_id: string
          entity_type: string
          from_status: string | null
          id: string
          occurred_at: string
          to_status: string | null
        }
        Insert: {
          action: string
          entity_id: string
          entity_type: string
          from_status?: string | null
          id?: string
          occurred_at?: string
          to_status?: string | null
        }
        Update: {
          action?: string
          entity_id?: string
          entity_type?: string
          from_status?: string | null
          id?: string
          occurred_at?: string
          to_status?: string | null
        }
        Relationships: []
      }
      clients: {
        Row: {
          billing_address: Json | null
          company_name: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          id: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          billing_address?: Json | null
          company_name: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          billing_address?: Json | null
          company_name?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          client_id: string | null
          cpu: string | null
          created_at: string
          form_factor: Database["public"]["Enums"]["form_factor"] | null
          gpu: string | null
          id: string
          make: string | null
          model: string | null
          notes: string | null
          purchase_id: string
          ram_gb: number | null
          received_at: string | null
          screen_size: number | null
          serial_number: string | null
          spec_template_id: string | null
          status: Database["public"]["Enums"]["inventory_status"]
          storage_gb: number | null
          storage_type: Database["public"]["Enums"]["storage_type"] | null
          unit_cost_cents: number
          updated_at: string
        }
        Insert: {
          client_id?: string | null
          cpu?: string | null
          created_at?: string
          form_factor?: Database["public"]["Enums"]["form_factor"] | null
          gpu?: string | null
          id?: string
          make?: string | null
          model?: string | null
          notes?: string | null
          purchase_id: string
          ram_gb?: number | null
          received_at?: string | null
          screen_size?: number | null
          serial_number?: string | null
          spec_template_id?: string | null
          status?: Database["public"]["Enums"]["inventory_status"]
          storage_gb?: number | null
          storage_type?: Database["public"]["Enums"]["storage_type"] | null
          unit_cost_cents: number
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          cpu?: string | null
          created_at?: string
          form_factor?: Database["public"]["Enums"]["form_factor"] | null
          gpu?: string | null
          id?: string
          make?: string | null
          model?: string | null
          notes?: string | null
          purchase_id?: string
          ram_gb?: number | null
          received_at?: string | null
          screen_size?: number | null
          serial_number?: string | null
          spec_template_id?: string | null
          status?: Database["public"]["Enums"]["inventory_status"]
          storage_gb?: number | null
          storage_type?: Database["public"]["Enums"]["storage_type"] | null
          unit_cost_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_spec_template_id_fkey"
            columns: ["spec_template_id"]
            isOneToOne: false
            referencedRelation: "spec_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          purchased_at: string
          quantity: number
          shipping_cost_cents: number
          source_name: string
          source_url: string | null
          tax_cents: number
          unit_cost_cents: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          purchased_at?: string
          quantity: number
          shipping_cost_cents?: number
          source_name: string
          source_url?: string | null
          tax_cents?: number
          unit_cost_cents: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          purchased_at?: string
          quantity?: number
          shipping_cost_cents?: number
          source_name?: string
          source_url?: string | null
          tax_cents?: number
          unit_cost_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      quote_line_items: {
        Row: {
          created_at: string
          display_description: string
          id: string
          inventory_item_id: string
          markup_flat_cents: number | null
          markup_percent: number | null
          quote_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_description?: string
          id?: string
          inventory_item_id: string
          markup_flat_cents?: number | null
          markup_percent?: number | null
          quote_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_description?: string
          id?: string
          inventory_item_id?: string
          markup_flat_cents?: number | null
          markup_percent?: number | null
          quote_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_line_items_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_line_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          accepted_at: string | null
          client_id: string
          created_at: string
          default_markup_percent: number
          expires_at: string | null
          id: string
          pdf_storage_path: string | null
          quote_number: string | null
          rejected_at: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["quote_status"]
          tax_rate_percent: number
          terms_text: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          client_id: string
          created_at?: string
          default_markup_percent?: number
          expires_at?: string | null
          id?: string
          pdf_storage_path?: string | null
          quote_number?: string | null
          rejected_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          tax_rate_percent?: number
          terms_text?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          client_id?: string
          created_at?: string
          default_markup_percent?: number
          expires_at?: string | null
          id?: string
          pdf_storage_path?: string | null
          quote_number?: string | null
          rejected_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          tax_rate_percent?: number
          terms_text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          company_address: string
          company_email: string
          company_name: string
          company_phone: string
          created_at: string
          default_markup_percent: number
          default_quote_expiration_days: number
          default_quote_terms: string
          default_tax_rate_percent: number
          id: number
          logo_storage_path: string | null
          updated_at: string
        }
        Insert: {
          company_address?: string
          company_email?: string
          company_name?: string
          company_phone?: string
          created_at?: string
          default_markup_percent?: number
          default_quote_expiration_days?: number
          default_quote_terms?: string
          default_tax_rate_percent?: number
          id?: number
          logo_storage_path?: string | null
          updated_at?: string
        }
        Update: {
          company_address?: string
          company_email?: string
          company_name?: string
          company_phone?: string
          created_at?: string
          default_markup_percent?: number
          default_quote_expiration_days?: number
          default_quote_terms?: string
          default_tax_rate_percent?: number
          id?: number
          logo_storage_path?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      spec_templates: {
        Row: {
          cpu: string | null
          created_at: string
          form_factor: Database["public"]["Enums"]["form_factor"] | null
          gpu: string | null
          id: string
          make: string | null
          model: string | null
          name: string
          notes: string | null
          ram_gb: number | null
          screen_size: number | null
          storage_gb: number | null
          storage_type: Database["public"]["Enums"]["storage_type"] | null
          updated_at: string
        }
        Insert: {
          cpu?: string | null
          created_at?: string
          form_factor?: Database["public"]["Enums"]["form_factor"] | null
          gpu?: string | null
          id?: string
          make?: string | null
          model?: string | null
          name: string
          notes?: string | null
          ram_gb?: number | null
          screen_size?: number | null
          storage_gb?: number | null
          storage_type?: Database["public"]["Enums"]["storage_type"] | null
          updated_at?: string
        }
        Update: {
          cpu?: string | null
          created_at?: string
          form_factor?: Database["public"]["Enums"]["form_factor"] | null
          gpu?: string | null
          id?: string
          make?: string | null
          model?: string | null
          name?: string
          notes?: string | null
          ram_gb?: number | null
          screen_size?: number | null
          storage_gb?: number | null
          storage_type?: Database["public"]["Enums"]["storage_type"] | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      form_factor: "laptop" | "desktop" | "workstation"
      inventory_status:
        | "ordered"
        | "available"
        | "reserved"
        | "quoted"
        | "sold"
        | "deployed"
        | "returned"
      quote_status: "draft" | "sent" | "accepted" | "rejected" | "expired"
      storage_type: "ssd" | "nvme" | "hdd"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      form_factor: ["laptop", "desktop", "workstation"],
      inventory_status: [
        "ordered",
        "available",
        "reserved",
        "quoted",
        "sold",
        "deployed",
        "returned",
      ],
      quote_status: ["draft", "sent", "accepted", "rejected", "expired"],
      storage_type: ["ssd", "nvme", "hdd"],
    },
  },
} as const
