
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_users": {
                  Row: {
                    "created_at": string,"email": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"role": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"campaigns": {
                  Row: {
                    "audience": string,"channel": string,"coupon_days": number,"created_at": string,"date_confirmed": boolean,"discount_percent": number,"enabled": boolean,"end_date": string | null,"id": string,"kind": string,"last_run_key": string | null,"message": string,"month_day": number | null,"name": string,"next_run_at": string | null,"send_time": string,"start_date": string,"weekday": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "audience"?: string,"channel"?: string,"coupon_days"?: number,"created_at"?: string,"date_confirmed"?: boolean,"discount_percent": number,"enabled"?: boolean,"end_date"?: string | null,"id"?: string,"kind": string,"last_run_key"?: string | null,"message": string,"month_day"?: number | null,"name": string,"next_run_at"?: string | null,"send_time"?: string,"start_date": string,"weekday"?: number | null
                  }
                  Update: {
                    "audience"?: string,"channel"?: string,"coupon_days"?: number,"created_at"?: string,"date_confirmed"?: boolean,"discount_percent"?: number,"enabled"?: boolean,"end_date"?: string | null,"id"?: string,"kind"?: string,"last_run_key"?: string | null,"message"?: string,"month_day"?: number | null,"name"?: string,"next_run_at"?: string | null,"send_time"?: string,"start_date"?: string,"weekday"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "id": number,"name": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: number,"name": string,"sort"?: number
                  }
                  Update: {
                    "id"?: number,"name"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"consents": {
                  Row: {
                    "created_at": string,"customer_id": string,"granted": boolean,"id": number,"source": string,"wording": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"granted": boolean,"id"?: never,"source": string,"wording": string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"granted"?: boolean,"id"?: never,"source"?: string,"wording"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"coupons": {
                  Row: {
                    "campaign_id": string | null,"code": string,"created_at": string,"customer_id": string,"discount_percent": number,"expires_at": string,"id": string,"min_order": number,"redeemed_at": string | null,"redeemed_by": string | null,"run_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"code": string,"created_at"?: string,"customer_id": string,"discount_percent": number,"expires_at": string,"id"?: string,"min_order"?: number,"redeemed_at"?: string | null,"redeemed_by"?: string | null,"run_key"?: string
                  }
                  Update: {
                    "campaign_id"?: string | null,"code"?: string,"created_at"?: string,"customer_id"?: string,"discount_percent"?: number,"expires_at"?: string,"id"?: string,"min_order"?: number,"redeemed_at"?: string | null,"redeemed_by"?: string | null,"run_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "coupons_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaign_results"
      referencedColumns: ["campaign_id"]
    },{
      foreignKeyName: "coupons_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "coupons_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "birth_day": number | null,"birth_month": number | null,"created_at": string,"email": string | null,"id": string,"is_demo": boolean,"marketing_opt_in": boolean,"name": string,"no_messages": boolean,"phone": string,"unsubscribe_token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_day"?: number | null,"birth_month"?: number | null,"created_at"?: string,"email"?: string | null,"id"?: string,"is_demo"?: boolean,"marketing_opt_in"?: boolean,"name": string,"no_messages"?: boolean,"phone": string,"unsubscribe_token"?: string
                  }
                  Update: {
                    "birth_day"?: number | null,"birth_month"?: number | null,"created_at"?: string,"email"?: string | null,"id"?: string,"is_demo"?: boolean,"marketing_opt_in"?: boolean,"name"?: string,"no_messages"?: boolean,"phone"?: string,"unsubscribe_token"?: string
                  }
                  Relationships: [
                    
                  ]
                },"message_logs": {
                  Row: {
                    "allow_fallback": boolean,"attempts": number,"body": string,"campaign_id": string | null,"channel": string,"code": string,"coupon_id": string | null,"created_at": string,"customer_id": string,"error": string | null,"expiry": string,"id": string,"is_test": boolean,"kind": string,"next_attempt_at": string,"offer": string,"provider_id": string | null,"run_key": string,"send_before": string,"status": string,"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_fallback"?: boolean,"attempts"?: number,"body": string,"campaign_id"?: string | null,"channel": string,"code": string,"coupon_id"?: string | null,"created_at"?: string,"customer_id": string,"error"?: string | null,"expiry": string,"id"?: string,"is_test"?: boolean,"kind": string,"next_attempt_at"?: string,"offer": string,"provider_id"?: string | null,"run_key": string,"send_before": string,"status"?: string,"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "allow_fallback"?: boolean,"attempts"?: number,"body"?: string,"campaign_id"?: string | null,"channel"?: string,"code"?: string,"coupon_id"?: string | null,"created_at"?: string,"customer_id"?: string,"error"?: string | null,"expiry"?: string,"id"?: string,"is_test"?: boolean,"kind"?: string,"next_attempt_at"?: string,"offer"?: string,"provider_id"?: string | null,"run_key"?: string,"send_before"?: string,"status"?: string,"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_logs_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaign_results"
      referencedColumns: ["campaign_id"]
    },{
      foreignKeyName: "message_logs_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_logs_coupon_id_fkey"
      columns: ["coupon_id"]
isOneToOne: false
      referencedRelation: "coupons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_logs_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "best_seller": boolean,"category_id": number,"created_at": string,"description": string,"id": string,"image_path": string | null,"is_veg": boolean,"name": string,"price": number,"sold_out": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "best_seller"?: boolean,"category_id": number,"created_at"?: string,"description"?: string,"id"?: string,"image_path"?: string | null,"is_veg"?: boolean,"name": string,"price": number,"sold_out"?: boolean
                  }
                  Update: {
                    "best_seller"?: boolean,"category_id"?: number,"created_at"?: string,"description"?: string,"id"?: string,"image_path"?: string | null,"is_veg"?: boolean,"name"?: string,"price"?: number,"sold_out"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"resets_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits": number,"key": string,"resets_at": string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"resets_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"settings": {
                  Row: {
                    "address": string,"coupon_days": number,"demo_since": string | null,"discount_percent": number,"email": string,"facebook": string,"hours": NonNullable<Json>,"id": number,"instagram": string,"min_order": number,"phone": string,"photos": NonNullable<Json>,"site_url": string,"story": string,"test_mode": boolean,"weekly_cap": number,"whatsapp": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string,"coupon_days"?: number,"demo_since"?: string | null,"discount_percent"?: number,"email"?: string,"facebook"?: string,"hours"?: NonNullable<Json>,"id"?: number,"instagram"?: string,"min_order"?: number,"phone"?: string,"photos"?: NonNullable<Json>,"site_url"?: string,"story"?: string,"test_mode"?: boolean,"weekly_cap"?: number,"whatsapp"?: string
                  }
                  Update: {
                    "address"?: string,"coupon_days"?: number,"demo_since"?: string | null,"discount_percent"?: number,"email"?: string,"facebook"?: string,"hours"?: NonNullable<Json>,"id"?: number,"instagram"?: string,"min_order"?: number,"phone"?: string,"photos"?: NonNullable<Json>,"site_url"?: string,"story"?: string,"test_mode"?: boolean,"weekly_cap"?: number,"whatsapp"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "campaign_results": {
                  Row: {
                    "campaign_id": string,"delivered": number | null,"failed": number | null,"redeemed": number | null,"sent": number | null,"tested": number | null,"waiting": number | null
                  }
                  ComputedFields: never
                  Insert: {
                           "campaign_id"?: string | null,"delivered"?: never,"failed"?: never,"redeemed"?: never,"sent"?: never,"tested"?: never,"waiting"?: never
                         }
                        Update: {
                           "campaign_id"?: string | null,"delivered"?: never,"failed"?: never,"redeemed"?: never,"sent"?: never,"tested"?: never,"waiting"?: never
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "birthday_within":
{ Args: { "p_day": number,"p_days": number,"p_from": string,"p_month": number }; Returns: boolean
                           },
"campaign_next_run":
{ Args: { "c": Omit<Database["public"]['Tables']["campaigns"]['Row'], Database["public"]['Tables']["campaigns"]['ComputedFields']>,"p_after": string }; Returns: string
                           },
"campaign_rank":
{ Args: { "p_kind": string }; Returns: number
                           },
"campaign_run_key":
{ Args: { "c": Omit<Database["public"]['Tables']["campaigns"]['Row'], Database["public"]['Tables']["campaigns"]['ComputedFields']>,"p_at": string }; Returns: string
                           },
"check_coupon":
{ Args: { "p_code": string }; Returns: Json
                           },
"claim_offer":
{ Args: { "p_birth_day"?: number,"p_birth_month"?: number,"p_consent": boolean,"p_email": string,"p_name": string,"p_phone": string,"p_wording": string }; Returns: Json
                           },
"clock":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"enqueue_due_campaigns":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"fail_message":
{ Args: { "p_error": string,"p_id": string }; Returns: undefined
                           },
"finish_setup":
{ Args: { "p_code": string,"p_email": string,"p_user": string }; Returns: boolean
                           },
"get_connections":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hit_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_seconds": number }; Returns: boolean
                           },
"in_audience":
{ Args: { "p_audience": string,"p_customer": string,"p_joined": string }; Returns: boolean
                           },
"is_role":
{ Args: { "roles": (string)[] }; Returns: boolean
                           },
"is_sample":
{ Args: { "p_customer": string }; Returns: boolean
                           },
"is_viewer":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"ist":
{ Args: { "d": string,"t": string }; Returns: string
                           },
"new_coupon_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"redeem_coupon":
{ Args: { "p_code": string }; Returns: Json
                           },
"refresh_demo":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"set_connection":
{ Args: { "p_name": string,"p_value": string }; Returns: undefined
                           },
"set_consent":
{ Args: { "p_customer": string,"p_granted": boolean,"p_source": string,"p_wording": string }; Returns: undefined
                           },
"setup_open":
{ Args: { "p_code": string }; Returns: boolean
                           },
"take_messages":
{ Args: { "p_limit": number }; Returns: {
              "allow_fallback": boolean,"attempts": number,"body": string,"channel": string,"code": string,"email": string,"expiry": string,"id": string,"is_test": boolean,"kind": string,"name": string,"offer": string,"phone": string,"subject": string,"unsubscribe_token": string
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
