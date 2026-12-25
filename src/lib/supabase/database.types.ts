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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
          sort_order: number
          show_dropdown: boolean
          show_in_menu: boolean
          menu_label: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
          show_dropdown?: boolean
          show_in_menu?: boolean
          menu_label?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          show_dropdown?: boolean
          show_in_menu?: boolean
          menu_label?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      admin_activity: {
        Row: {
          action: string
          actor_id: string | null
          area: string
          created_at: string
          detail: string | null
          id: string
          sensitive: boolean
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          area: string
          created_at?: string
          detail?: string | null
          id?: string
          sensitive?: boolean
        }
        Update: {
          action?: string
          actor_id?: string | null
          area?: string
          created_at?: string
          detail?: string | null
          id?: string
          sensitive?: boolean
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      customer_activity: {
        Row: {
          actor_id: string | null
          channel: string | null
          created_at: string
          customer_id: string
          detail: string | null
          direction: string | null
          id: string
          kind: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          channel?: string | null
          created_at?: string
          customer_id: string
          detail?: string | null
          direction?: string | null
          id?: string
          kind: string
          summary: string
        }
        Update: {
          actor_id?: string | null
          channel?: string | null
          created_at?: string
          customer_id?: string
          detail?: string | null
          direction?: string | null
          id?: string
          kind?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_activity_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          address: string
          area: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          district: string
          id: string
          is_default: boolean
          label: string
          landmark: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          area?: string | null
          created_at?: string
          created_by?: string | null
          customer_id: string
          district: string
          id?: string
          is_default?: boolean
          label?: string
          landmark?: string | null
        }
        Update: {
          address?: string
          area?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string
          district?: string
          id?: string
          is_default?: boolean
          label?: string
          landmark?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_duplicate_dismissals: {
        Row: {
          created_at: string
          customer_a: string
          customer_b: string
          dismissed_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_a: string
          customer_b: string
          dismissed_by?: string | null
        }
        Update: {
          created_at?: string
          customer_a?: string
          customer_b?: string
          dismissed_by?: string | null
        }
        Relationships: []
      }
      customer_notes: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          customer_id: string
          id: string
          pinned: boolean
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          customer_id: string
          id?: string
          pinned?: boolean
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          customer_id?: string
          id?: string
          pinned?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "customer_notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          alt_phone: string | null
          archived_at: string | null
          created_at: string
          created_by: string | null
          customer_no: number
          email: string | null
          full_name: string
          id: string
          merged_into: string | null
          phone: string | null
          social_handle: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          alt_phone?: string | null
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_no?: number
          email?: string | null
          full_name: string
          id?: string
          merged_into?: string | null
          phone?: string | null
          social_handle?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          alt_phone?: string | null
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_no?: number
          email?: string | null
          full_name?: string
          id?: string
          merged_into?: string | null
          phone?: string | null
          social_handle?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_merged_into_fkey"
            columns: ["merged_into"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      inbox_conversations: {
        Row: {
          assigned_to: string | null
          avatar_url: string | null
          channel: string
          contact_handle: string | null
          contact_name: string | null
          created_at: string
          customer_id: string | null
          external_id: string
          id: string
          last_inbound_at: string | null
          last_message_at: string | null
          last_message_preview: string | null
          status: string
          unread_count: number
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          avatar_url?: string | null
          channel: string
          contact_handle?: string | null
          contact_name?: string | null
          created_at?: string
          customer_id?: string | null
          external_id: string
          id?: string
          last_inbound_at?: string | null
          last_message_at?: string | null
          last_message_preview?: string | null
          status?: string
          unread_count?: number
        }
        Update: {
          assigned_to?: string | null
          avatar_url?: string | null
          channel?: string
          contact_handle?: string | null
          contact_name?: string | null
          created_at?: string
          customer_id?: string | null
          external_id?: string
          id?: string
          last_inbound_at?: string | null
          last_message_at?: string | null
          last_message_preview?: string | null
          status?: string
          unread_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "inbox_conversations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      inbox_messages: {
        Row: {
          attachments: Json
          body: string | null
          conversation_id: string
          created_at: string
          direction: string
          error: string | null
          external_message_id: string | null
          id: string
          sent_by: string | null
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json
          body?: string | null
          conversation_id: string
          created_at?: string
          direction: string
          error?: string | null
          external_message_id?: string | null
          id?: string
          sent_by?: string | null
          source?: string
          status?: string
        }
        Update: {
          attachments?: Json
          body?: string | null
          conversation_id?: string
          created_at?: string
          direction?: string
          error?: string | null
          external_message_id?: string | null
          id?: string
          sent_by?: string | null
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "inbox_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "inbox_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      inbox_quick_replies: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          title?: string
        }
        Relationships: []
      }
      inventory_allocations: {
        Row: {
          batch_id: string
          created_at: string
          id: string
          order_item_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          id?: string
          order_item_id: string
          quantity: number
        }
        Update: {
          batch_id?: string
          created_at?: string
          id?: string
          order_item_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_allocations_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "inventory_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_allocations_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_batches: {
        Row: {
          created_at: string
          damaged_quantity: number
          duties_allocated: number
          freight_allocated: number
          id: string
          landed_unit_cost: number | null
          notes: string | null
          other_cost_allocated: number
          purchase_date: string
          purchase_quantity: number
          remaining_quantity: number
          supplier_id: string | null
          supplier_unit_cost: number
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          damaged_quantity?: number
          duties_allocated?: number
          freight_allocated?: number
          id?: string
          landed_unit_cost?: never
          notes?: string | null
          other_cost_allocated?: number
          purchase_date?: string
          purchase_quantity: number
          remaining_quantity: number
          supplier_id?: string | null
          supplier_unit_cost: number
          variant_id: string
        }
        Update: {
          created_at?: string
          damaged_quantity?: number
          duties_allocated?: number
          freight_allocated?: number
          id?: string
          landed_unit_cost?: never
          notes?: string | null
          other_cost_allocated?: number
          purchase_date?: string
          purchase_quantity?: number
          remaining_quantity?: number
          supplier_id?: string | null
          supplier_unit_cost?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_batches_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_batches_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor_id: string | null
          created_at: string
          detail: string | null
          id: string
          kind: string
          order_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          order_id: string
          summary: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          order_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          quantity: number
          unit_cost_at_sale: number
          unit_price: number
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          quantity: number
          unit_cost_at_sale: number
          unit_price: number
          variant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          quantity?: number
          unit_cost_at_sale?: number
          unit_price?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          customer_id: string | null
          discount: number
          id: string
          notes: string | null
          payment_method: string | null
          payment_status: string
          placed_at: string
          shipping_address: string | null
          shipping_fee: number
          status: string
          subtotal: number
          total: number
          cancel_reason: string | null
          cancelled_at: string | null
          channel: string
          courier: string | null
          created_by: string | null
          delivery_zone: string | null
          fulfillment_status: string
          order_no: number
          refund_amount: number | null
          refund_method: string | null
          refunded_at: string | null
          return_reason: string | null
          shipment_status: string
          tracking_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          customer_id?: string | null
          discount?: number
          id?: string
          notes?: string | null
          payment_method?: string | null
          payment_status?: string
          placed_at?: string
          shipping_address?: string | null
          shipping_fee?: number
          status?: string
          subtotal?: number
          total?: number
          cancel_reason?: string | null
          cancelled_at?: string | null
          channel?: string
          courier?: string | null
          created_by?: string | null
          delivery_zone?: string | null
          fulfillment_status?: string
          order_no?: number
          refund_amount?: number | null
          refund_method?: string | null
          refunded_at?: string | null
          return_reason?: string | null
          shipment_status?: string
          tracking_number?: string | null
          updated_at?: string
        }
        Update: {
          customer_id?: string | null
          discount?: number
          id?: string
          notes?: string | null
          payment_method?: string | null
          payment_status?: string
          placed_at?: string
          shipping_address?: string | null
          shipping_fee?: number
          status?: string
          subtotal?: number
          total?: number
          cancel_reason?: string | null
          cancelled_at?: string | null
          channel?: string
          courier?: string | null
          created_by?: string | null
          delivery_zone?: string | null
          fulfillment_status?: string
          order_no?: number
          refund_amount?: number | null
          refund_method?: string | null
          refunded_at?: string | null
          return_reason?: string | null
          shipment_status?: string
          tracking_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          product_id: string
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          product_id: string
          sort_order?: number
          url: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          product_id?: string
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          body: string
          created_at: string
          customer_id: string | null
          details: Json
          display_name: string
          entered_by: string | null
          helpful_yes: number
          id: string
          location: string | null
          moderated_at: string | null
          moderated_by: string | null
          photos: string[]
          product_id: string
          rating: number
          source: string
          status: string
          title: string
          variant_label: string | null
          verified: boolean
        }
        Insert: {
          body: string
          created_at?: string
          customer_id?: string | null
          details?: Json
          display_name: string
          entered_by?: string | null
          helpful_yes?: number
          id?: string
          location?: string | null
          moderated_at?: string | null
          moderated_by?: string | null
          photos?: string[]
          product_id: string
          rating: number
          source?: string
          status?: string
          title: string
          variant_label?: string | null
          verified?: boolean
        }
        Update: {
          body?: string
          created_at?: string
          customer_id?: string | null
          details?: Json
          display_name?: string
          entered_by?: string | null
          helpful_yes?: number
          id?: string
          location?: string | null
          moderated_at?: string | null
          moderated_by?: string | null
          photos?: string[]
          product_id?: string
          rating?: number
          source?: string
          status?: string
          title?: string
          variant_label?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      product_variants: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          product_id: string
          reorder_threshold: number
          selling_price: number
          sku_code: string
          variant_label: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          product_id: string
          reorder_threshold?: number
          selling_price: number
          sku_code: string
          variant_label?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          product_id?: string
          reorder_threshold?: number
          selling_price?: number
          sku_code?: string
          variant_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string | null
          created_at: string
          currency: string
          description: string | null
          compare_at_price: number | null
          details: string | null
          headline: string | null
          how_to_use: string[]
          og_image_url: string | null
          returns_note: string | null
          seo_description: string | null
          seo_keywords: string[]
          seo_title: string | null
          specs: Json
          subtitle: string | null
          id: string
          name: string
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          compare_at_price?: number | null
          details?: string | null
          headline?: string | null
          how_to_use?: string[]
          og_image_url?: string | null
          returns_note?: string | null
          seo_description?: string | null
          seo_keywords?: string[]
          seo_title?: string | null
          specs?: Json
          subtitle?: string | null
          id?: string
          name: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          compare_at_price?: number | null
          details?: string | null
          headline?: string | null
          how_to_use?: string[]
          og_image_url?: string | null
          returns_note?: string | null
          seo_description?: string | null
          seo_keywords?: string[]
          seo_title?: string | null
          specs?: Json
          subtitle?: string | null
          id?: string
          name?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          role?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          role?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          draft: Json | null
          key: string
          published: Json | null
          published_at: string | null
          published_by: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          draft?: Json | null
          key: string
          published?: Json | null
          published_at?: string | null
          published_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          draft?: Json | null
          key?: string
          published?: Json | null
          published_at?: string | null
          published_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      suppliers: {
        Row: {
          bin: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          bin?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
        }
        Update: {
          bin?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
        }
        Relationships: []
      }
      fin_accounts: {
        Row: {
          id: string
          code: string
          name: string
          type: string
          subtype: string
          fin_group: string | null
          description: string | null
          is_system: boolean
          is_active: boolean
          sort_order: number
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          code: string
          name: string
          type: string
          subtype: string
          fin_group?: string | null
          description?: string | null
          is_system?: boolean
          is_active?: boolean
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          code?: string
          name?: string
          type?: string
          subtype?: string
          fin_group?: string | null
          description?: string | null
          is_system?: boolean
          is_active?: boolean
          sort_order?: number
          created_at?: string
        }
        Relationships: []
      }
      fin_entries: {
        Row: {
          id: string
          entry_no: number
          kind: string
          title: string
          tax_year: string | null
          campaign_id: string | null
          entry_date: string
          status: string
          amount: number
          source_type: string
          source_id: string | null
          order_id: string | null
          supplier_id: string | null
          customer_id: string | null
          counterparty: string | null
          payment_method: string | null
          reference: string | null
          notes: string | null
          attachment_url: string | null
          reverses_entry_id: string | null
          reversal_reason: string | null
          created_by: string | null
          posted_by: string | null
          posted_at: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          title: string
          tax_year?: string | null
          campaign_id?: string | null
          entry_date?: string
          status?: string
          amount?: number
          source_type?: string
          source_id?: string | null
          order_id?: string | null
          supplier_id?: string | null
          customer_id?: string | null
          counterparty?: string | null
          payment_method?: string | null
          reference?: string | null
          notes?: string | null
          attachment_url?: string | null
          reverses_entry_id?: string | null
          reversal_reason?: string | null
          created_by?: string | null
          posted_by?: string | null
          posted_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          kind?: string
          title?: string
          tax_year?: string | null
          campaign_id?: string | null
          entry_date?: string
          status?: string
          amount?: number
          source_type?: string
          source_id?: string | null
          order_id?: string | null
          supplier_id?: string | null
          customer_id?: string | null
          counterparty?: string | null
          payment_method?: string | null
          reference?: string | null
          notes?: string | null
          attachment_url?: string | null
          reverses_entry_id?: string | null
          reversal_reason?: string | null
          created_by?: string | null
          posted_by?: string | null
          posted_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          { foreignKeyName: "fin_entries_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] },
          { foreignKeyName: "fin_entries_supplier_id_fkey"; columns: ["supplier_id"]; isOneToOne: false; referencedRelation: "suppliers"; referencedColumns: ["id"] },
          { foreignKeyName: "fin_entries_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "customers"; referencedColumns: ["id"] },
          { foreignKeyName: "fin_entries_reverses_entry_id_fkey"; columns: ["reverses_entry_id"]; isOneToOne: true; referencedRelation: "fin_entries"; referencedColumns: ["id"] }
        ]
      }
      fin_tax_rules: {
        Row: {
          id: string
          kind: string
          name: string
          effective_from: string
          effective_to: string | null
          method: string | null
          slabs: Json | null
          flat_rate: number | null
          minimum_tax: number | null
          vat_rate: number | null
          category_id: string | null
          prices_include_vat: boolean
          source: string | null
          reviewed_by_accountant: boolean
          notes: string | null
          created_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          name: string
          effective_from: string
          effective_to?: string | null
          method?: string | null
          slabs?: Json | null
          flat_rate?: number | null
          minimum_tax?: number | null
          vat_rate?: number | null
          category_id?: string | null
          prices_include_vat?: boolean
          source?: string | null
          reviewed_by_accountant?: boolean
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          kind?: string
          name?: string
          effective_from?: string
          effective_to?: string | null
          method?: string | null
          slabs?: Json | null
          flat_rate?: number | null
          minimum_tax?: number | null
          vat_rate?: number | null
          category_id?: string | null
          prices_include_vat?: boolean
          source?: string | null
          reviewed_by_accountant?: boolean
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "fin_tax_rules_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "categories"; referencedColumns: ["id"] }
        ]
      }
      fin_tax_adjustments: {
        Row: {
          id: string
          tax_year: string
          description: string
          amount: number
          reviewed_by_accountant: boolean
          notes: string | null
          created_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          tax_year: string
          description: string
          amount: number
          reviewed_by_accountant?: boolean
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tax_year?: string
          description?: string
          amount?: number
          reviewed_by_accountant?: boolean
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      fin_tds_records: {
        Row: {
          id: string
          tax_year: string
          deducted_on: string
          deducted_by: string
          description: string | null
          amount: number
          certificate_path: string | null
          certificate_received: boolean
          created_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          tax_year: string
          deducted_on: string
          deducted_by: string
          description?: string | null
          amount: number
          certificate_path?: string | null
          certificate_received?: boolean
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tax_year?: string
          deducted_on?: string
          deducted_by?: string
          description?: string | null
          amount?: number
          certificate_path?: string | null
          certificate_received?: boolean
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      fin_vat_returns: {
        Row: {
          id: string
          period_month: string
          output_vat: number
          input_vat: number
          adjustments: number
          payable: number
          status: string
          filed_on: string | null
          reference: string | null
          document_path: string | null
          payment_entry_id: string | null
          notes: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          period_month: string
          output_vat?: number
          input_vat?: number
          adjustments?: number
          status?: string
          filed_on?: string | null
          reference?: string | null
          document_path?: string | null
          payment_entry_id?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          period_month?: string
          output_vat?: number
          input_vat?: number
          adjustments?: number
          status?: string
          filed_on?: string | null
          reference?: string | null
          document_path?: string | null
          payment_entry_id?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      fin_compliance_items: {
        Row: {
          id: string
          title: string
          kind: string
          due_date: string
          recurrence: string
          remind_days: number
          status: string
          completed_on: string | null
          notes: string | null
          created_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          title: string
          kind: string
          due_date: string
          recurrence?: string
          remind_days?: number
          status?: string
          completed_on?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          kind?: string
          due_date?: string
          recurrence?: string
          remind_days?: number
          status?: string
          completed_on?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      fin_tax_documents: {
        Row: {
          id: string
          doc_type: string
          title: string
          tax_year: string | null
          doc_date: string | null
          file_path: string
          file_name: string | null
          notes: string | null
          uploaded_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          doc_type: string
          title: string
          tax_year?: string | null
          doc_date?: string | null
          file_path: string
          file_name?: string | null
          notes?: string | null
          uploaded_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          doc_type?: string
          title?: string
          tax_year?: string | null
          doc_date?: string | null
          file_path?: string
          file_name?: string | null
          notes?: string | null
          uploaded_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      fin_campaigns: {
        Row: {
          id: string
          code: string
          name: string
          start_date: string
          end_date: string
          product_ids: string[]
          category_ids: string[]
          notes: string | null
          created_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          code: string
          name: string
          start_date: string
          end_date: string
          product_ids?: string[]
          category_ids?: string[]
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          code?: string
          name?: string
          start_date?: string
          end_date?: string
          product_ids?: string[]
          category_ids?: string[]
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      fin_planned_items: {
        Row: {
          id: string
          title: string
          direction: string
          category: string
          amount: number
          expected_date: string
          recurrence: string
          status: string
          notes: string | null
          created_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          title: string
          direction: string
          category: string
          amount: number
          expected_date: string
          recurrence?: string
          status?: string
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          direction?: string
          category?: string
          amount?: number
          expected_date?: string
          recurrence?: string
          status?: string
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      fin_budgets: {
        Row: {
          id: string
          month: string
          area: string
          amount: number
          created_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          month: string
          area: string
          amount: number
          created_by?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          month?: string
          area?: string
          amount?: number
          created_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      fin_targets: {
        Row: {
          id: string
          month: string
          metric: string
          target: number
          created_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          month: string
          metric: string
          target: number
          created_by?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          month?: string
          metric?: string
          target?: number
          created_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      fin_profit_allocations: {
        Row: {
          id: string
          label: string
          basis: string
          period_from: string | null
          period_to: string | null
          campaign_id: string | null
          net_profit: number
          founder_reward: number
          reinvestment: number
          reserve: number
          payout_entry_id: string | null
          notes: string | null
          created_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          label: string
          basis: string
          period_from?: string | null
          period_to?: string | null
          campaign_id?: string | null
          net_profit: number
          founder_reward?: number
          reinvestment?: number
          reserve?: number
          payout_entry_id?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          label?: string
          basis?: string
          period_from?: string | null
          period_to?: string | null
          campaign_id?: string | null
          net_profit?: number
          founder_reward?: number
          reinvestment?: number
          reserve?: number
          payout_entry_id?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      fin_risk_alerts: {
        Row: {
          id: string
          key: string
          category: string
          severity: string
          title: string
          description: string
          impact: number | null
          recommendation: string
          action_href: string | null
          data: Json
          status: string
          auto_resolved: boolean
          first_detected_at: string
          last_detected_at: string
          resolved_at: string | null
          resolved_by: string | null
          resolution_note: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          category: string
          severity: string
          title: string
          description: string
          impact?: number | null
          recommendation: string
          action_href?: string | null
          data?: Json
          status?: string
          auto_resolved?: boolean
          first_detected_at?: string
          last_detected_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolution_note?: string | null
        }
        Update: {
          id?: string
          key?: string
          category?: string
          severity?: string
          title?: string
          description?: string
          impact?: number | null
          recommendation?: string
          action_href?: string | null
          data?: Json
          status?: string
          auto_resolved?: boolean
          first_detected_at?: string
          last_detected_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolution_note?: string | null
        }
        Relationships: []
      }
      fin_entry_lines: {
        Row: {
          id: string
          entry_id: string
          account_id: string
          debit: number
          credit: number
          memo: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          entry_id: string
          account_id: string
          debit?: number
          credit?: number
          memo?: string | null
        }
        Update: {
          id?: string
          entry_id?: string
          account_id?: string
          debit?: number
          credit?: number
          memo?: string | null
        }
        Relationships: [
          { foreignKeyName: "fin_entry_lines_entry_id_fkey"; columns: ["entry_id"]; isOneToOne: false; referencedRelation: "fin_entries"; referencedColumns: ["id"] },
          { foreignKeyName: "fin_entry_lines_account_id_fkey"; columns: ["account_id"]; isOneToOne: false; referencedRelation: "fin_accounts"; referencedColumns: ["id"] }
        ]
      }
      fin_stock_baseline: {
        Row: { batch_id: string; units: number; offset_amount: number; created_at: string }
        ComputedFields: never
        Insert: { batch_id: string; units: number; offset_amount?: number; created_at?: string }
        Update: { batch_id?: string; units?: number; offset_amount?: number; created_at?: string }
        Relationships: []
      }
      fin_cod_settlements: {
        Row: {
          id: string
          courier: string
          settled_on: string
          reference: string | null
          deposit_account_id: string
          collected: number
          fee: number
          written_off: number
          received: number
          notes: string | null
          entry_id: string
          created_by: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: [
          { foreignKeyName: "fin_cod_settlements_entry_id_fkey"; columns: ["entry_id"]; isOneToOne: true; referencedRelation: "fin_entries"; referencedColumns: ["id"] },
          { foreignKeyName: "fin_cod_settlements_deposit_account_id_fkey"; columns: ["deposit_account_id"]; isOneToOne: false; referencedRelation: "fin_accounts"; referencedColumns: ["id"] }
        ]
      }
      fin_cod_settlement_lines: {
        Row: { id: string; settlement_id: string; order_id: string; expected: number; collected: number; written_off: number }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: [
          { foreignKeyName: "fin_cod_settlement_lines_settlement_id_fkey"; columns: ["settlement_id"]; isOneToOne: false; referencedRelation: "fin_cod_settlements"; referencedColumns: ["id"] },
          { foreignKeyName: "fin_cod_settlement_lines_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] }
        ]
      }
      payment_transactions: {
        Row: { id: string; order_id: string; provider: string; mode: string; tran_id: string; amount: number; currency: string; status: string; session_key: string | null; failure_reason: string | null; val_id: string | null; bank_tran_id: string | null; card_type: string | null; card_brand: string | null; card_issuer: string | null; card_no: string | null; paid_amount: number | null; store_amount: number | null; fee: number | null; risk_level: string | null; risk_title: string | null; refunded_amount: number; initiated_by: string | null; initiated_at: string; validated_at: string | null; updated_at: string }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: [{ foreignKeyName: "payment_transactions_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] }]
      }
      payment_events: {
        Row: { id: number; payment_id: string | null; source: string; status: string | null; note: string | null; data: Json | null; created_at: string }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: [{ foreignKeyName: "payment_events_payment_id_fkey"; columns: ["payment_id"]; isOneToOne: false; referencedRelation: "payment_transactions"; referencedColumns: ["id"] }]
      }
      payment_refunds: {
        Row: { id: string; payment_id: string; amount: number; remarks: string | null; refund_ref_id: string | null; status: string; error: string | null; requested_by: string | null; created_at: string; updated_at: string }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: [{ foreignKeyName: "payment_refunds_payment_id_fkey"; columns: ["payment_id"]; isOneToOne: false; referencedRelation: "payment_transactions"; referencedColumns: ["id"] }]
      }
      payment_gateway_link: {
        Row: { id: number; secret_hash: string; mode: string; store_id: string; linked_by: string | null; linked_at: string }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: []
      }
      fin_cost_profiles: {
        Row: { id: string; variant_id: string | null; packaging: number; outbound_delivery: number; customer_delivery_charge: number; cod_fee_pct: number; gateway_fee_pct: number; marketing_per_order: number; return_allowance_pct: number; other_per_unit: number; target_margin_pct: number; notes: string | null; updated_by: string | null; updated_at: string }
        ComputedFields: never
        Insert: { id?: string; variant_id?: string | null; packaging?: number; outbound_delivery?: number; customer_delivery_charge?: number; cod_fee_pct?: number; gateway_fee_pct?: number; marketing_per_order?: number; return_allowance_pct?: number; other_per_unit?: number; target_margin_pct?: number; notes?: string | null; updated_by?: string | null; updated_at?: string }
        Update: { id?: string; variant_id?: string | null; packaging?: number; outbound_delivery?: number; customer_delivery_charge?: number; cod_fee_pct?: number; gateway_fee_pct?: number; marketing_per_order?: number; return_allowance_pct?: number; other_per_unit?: number; target_margin_pct?: number; notes?: string | null; updated_by?: string | null; updated_at?: string }
        Relationships: [{ foreignKeyName: "fin_cost_profiles_variant_id_fkey"; columns: ["variant_id"]; isOneToOne: false; referencedRelation: "product_variants"; referencedColumns: ["id"] }]
      }
      product_price_history: {
        Row: { id: string; variant_id: string; old_price: number | null; new_price: number; changed_by: string | null; changed_at: string }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: [{ foreignKeyName: "product_price_history_variant_id_fkey"; columns: ["variant_id"]; isOneToOne: false; referencedRelation: "product_variants"; referencedColumns: ["id"] }]
      }
      fin_purchase_tax: {
        Row: { batch_id: string; invoice_no: string | null; invoice_date: string | null; supplier_bin: string | null; taxable_amount: number; vat_rate: number; vat_amount: number; other_tax: number; invoice_verified: boolean; document_id: string | null; notes: string | null; updated_by: string | null; updated_at: string }
        ComputedFields: never
        Insert: { batch_id: string; invoice_no?: string | null; invoice_date?: string | null; supplier_bin?: string | null; taxable_amount?: number; vat_rate?: number; vat_amount?: number; other_tax?: number; invoice_verified?: boolean; document_id?: string | null; notes?: string | null; updated_by?: string | null; updated_at?: string }
        Update: { batch_id?: string; invoice_no?: string | null; invoice_date?: string | null; supplier_bin?: string | null; taxable_amount?: number; vat_rate?: number; vat_amount?: number; other_tax?: number; invoice_verified?: boolean; document_id?: string | null; notes?: string | null; updated_by?: string | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "fin_purchase_tax_batch_id_fkey"; columns: ["batch_id"]; isOneToOne: true; referencedRelation: "inventory_batches"; referencedColumns: ["id"] },
          { foreignKeyName: "fin_purchase_tax_document_id_fkey"; columns: ["document_id"]; isOneToOne: false; referencedRelation: "fin_tax_documents"; referencedColumns: ["id"] }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      inbox_ingest: {
        Args: {
          p_at: string
          p_attachments: Json
          p_avatar?: string
          p_body: string
          p_channel: string
          p_direction: string
          p_external_id: string
          p_external_message_id: string
          p_handle?: string
          p_name?: string
          p_secret: string
        }
        Returns: string
      }
      inbox_mark_read_until: {
        Args: { p_channel: string; p_external_id: string; p_secret: string; p_until: string }
        Returns: undefined
      }
      inbox_secret_is_set: { Args: Record<PropertyKey, never>; Returns: boolean }
      inbox_set_secret_hash: { Args: { p_hash: string }; Returns: undefined }
      inbox_status: {
        Args: { p_error?: string; p_external_message_id: string; p_secret: string; p_status: string }
        Returns: undefined
      }
      admin_grant_staff: {
        Args: { p_email: string; p_name?: string; p_role: string }
        Returns: string
      }
      admin_list_staff: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          full_name: string | null
          last_sign_in_at: string | null
          role: string
          user_id: string
        }[]
      }
      admin_remove_staff: { Args: { p_user: string }; Returns: undefined }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      variant_stock: { Args: { p_variant_ids: string[] }; Returns: { variant_id: string; on_hand: number }[] }
      get_site_content: {
        Args: Record<PropertyKey, never>
        Returns: { key: string; value: Json; published_at: string | null }[]
      }
      update_my_staff_name: { Args: { p_name: string }; Returns: undefined }
      confirm_order_stock: { Args: { p_order_id: string }; Returns: undefined }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      release_order_stock: { Args: { p_order_id: string }; Returns: undefined }
      fin_save_entry: { Args: { p_id: string | null; p_header: Json; p_lines: Json; p_post: boolean }; Returns: string }
      fin_reverse_entry: { Args: { p_id: string; p_reason: string }; Returns: string }
      fin_sync_vat_return: { Args: { p_id: string }; Returns: undefined }
      fin_record_cod_settlement: { Args: { p: Json }; Returns: string }
      fin_cod_orders: {
        Args: Record<PropertyKey, never>
        Returns: {
          order_id: string
          order_no: number
          courier: string | null
          tracking_number: string | null
          customer_name: string | null
          total: number
          collected: number
          written_off: number
          outstanding: number
          delivered_on: string
          payment_status: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
