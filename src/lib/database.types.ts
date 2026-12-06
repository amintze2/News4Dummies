// Hand-written to match supabase/migrations/ (Iteration 1 schema). Regenerate
// with `supabase gen types typescript --linked > src/lib/database.types.ts`
// once the CLI is linked; the shape below is what that command produces.

export type Database = {
  public: {
    Tables: {
      users: {
        Row: { id: string; name: string; created_at: string };
        Insert: { id?: string; name: string; created_at?: string };
        Update: { id?: string; name?: string; created_at?: string };
        Relationships: [];
      };
      feed_items: {
        Row: {
          id: string;
          guid: string;
          source: string;
          title: string;
          summary: string | null;
          url: string;
          author: string | null;
          published_at: string | null;
          fetched_at: string;
        };
        Insert: {
          id?: string;
          guid: string;
          source: string;
          title: string;
          summary?: string | null;
          url: string;
          author?: string | null;
          published_at?: string | null;
          fetched_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["feed_items"]["Insert"]>;
        Relationships: [];
      };
      articles: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          url: string;
          source: string | null;
          author: string | null;
          published_at: string | null;
          body_text: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          url: string;
          source?: string | null;
          author?: string | null;
          published_at?: string | null;
          body_text?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["articles"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "articles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type UserRow = Database["public"]["Tables"]["users"]["Row"];
export type FeedItemRow = Database["public"]["Tables"]["feed_items"]["Row"];
export type ArticleRow = Database["public"]["Tables"]["articles"]["Row"];
