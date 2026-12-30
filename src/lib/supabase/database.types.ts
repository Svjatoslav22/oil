export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.2';
  };
  public: {
    Tables: {
      order_items: {
        Row: {
          created_at: string;
          id: number;
          order_id: number;
          product_id: string;
          product_name: string;
          quantity: number;
          unit_price_uah: number;
          variant_id: string;
          variant_label: string;
        };
        Insert: {
          created_at?: string;
          id?: never;
          order_id: number;
          product_id: string;
          product_name: string;
          quantity: number;
          unit_price_uah: number;
          variant_id: string;
          variant_label: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          order_id?: number;
          product_id?: string;
          product_name?: string;
          quantity?: number;
          unit_price_uah?: number;
          variant_id?: string;
          variant_label?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      orders: {
        Row: {
          city: string;
          comment: string;
          created_at: string;
          customer_name: string;
          id: number;
          order_number: string;
          phone: string;
          status: string;
          telegram_message_id: number | null;
          total_uah: number;
          updated_at: string;
        };
        Insert: {
          city: string;
          comment?: string;
          created_at?: string;
          customer_name: string;
          id?: never;
          order_number: string;
          phone: string;
          status?: string;
          telegram_message_id?: number | null;
          total_uah: number;
          updated_at?: string;
        };
        Update: {
          city?: string;
          comment?: string;
          created_at?: string;
          customer_name?: string;
          id?: never;
          order_number?: string;
          phone?: string;
          status?: string;
          telegram_message_id?: number | null;
          total_uah?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          author: string;
          city: string | null;
          created_at: string;
          id: number;
          is_published: boolean;
          product: string | null;
          rating: number;
          review_date: string;
          text: string;
        };
        Insert: {
          author: string;
          city?: string | null;
          created_at?: string;
          id?: never;
          is_published?: boolean;
          product?: string | null;
          rating: number;
          review_date?: string;
          text: string;
        };
        Update: {
          author?: string;
          city?: string | null;
          created_at?: string;
          id?: never;
          is_published?: boolean;
          product?: string | null;
          rating?: number;
          review_date?: string;
          text?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
