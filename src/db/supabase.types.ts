export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      players: {
        Row: {
          created_at: string;
          first_name: string;
          id: number;
          nationality: Database['public']['Enums']['country_code'];
          sex: Database['public']['Enums']['player_sex'];
          surname: string;
          surname_prefix: string | null;
          surname_suffix: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          first_name: string;
          id?: never;
          nationality: Database['public']['Enums']['country_code'];
          sex: Database['public']['Enums']['player_sex'];
          surname: string;
          surname_prefix?: string | null;
          surname_suffix?: string | null;
        };
        Update: {
          created_at?: string;
          first_name?: string;
          id?: never;
          nationality?: Database['public']['Enums']['country_code'];
          sex?: Database['public']['Enums']['player_sex'];
          surname?: string;
          surname_prefix?: string | null;
          surname_suffix?: string | null;
        };
        Relationships: [];
      };
      tournament_results: {
        Row: {
          created_at: string;
          place: number;
          player_id: number;
          points: number;
          tournament_id: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          place: number;
          player_id: number;
          points: number;
          tournament_id: number;
        };
        Update: {
          created_at?: string;
          place?: number;
          player_id?: number;
          points?: number;
          tournament_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'tournament_results_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tournament_results_tournament_id_fkey';
            columns: ['tournament_id'];
            isOneToOne: false;
            referencedRelation: 'tournaments';
            referencedColumns: ['id'];
          },
        ];
      };
      tournament_series: {
        Row: {
          created_at: string;
          id: number;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          name: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          name?: string;
        };
        Relationships: [];
      };
      tournaments: {
        Row: {
          created_at: string;
          end_date: string;
          host_country: Database['public']['Enums']['country_code'];
          id: number;
          name: string;
          series_id: number;
          start_date: string;
          venue_map_url: string;
          venue_name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          end_date: string;
          host_country: Database['public']['Enums']['country_code'];
          id?: never;
          name: string;
          series_id: number;
          start_date: string;
          venue_map_url: string;
          venue_name: string;
        };
        Update: {
          created_at?: string;
          end_date?: string;
          host_country?: Database['public']['Enums']['country_code'];
          id?: never;
          name?: string;
          series_id?: number;
          start_date?: string;
          venue_map_url?: string;
          venue_name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'tournaments_series_id_fkey';
            columns: ['series_id'];
            isOneToOne: false;
            referencedRelation: 'tournament_series';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      player_nationalities: {
        Row: {
          nationality: Database['public']['Enums']['country_code'];
        };
        ComputedFields: never;
        Relationships: [];
      };
      tournament_host_countries: {
        Row: {
          host_country: Database['public']['Enums']['country_code'];
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      players_sorted: {
        Args: { ranking_date?: string; ui_language: string };
        Returns: Database['public']['CompositeTypes']['player_sorted'][];
        SetofOptions: {
          from: '*';
          to: 'player_sorted';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      tournaments_sorted: {
        Args: { ui_language: string };
        Returns: Database['public']['CompositeTypes']['tournament_sorted'][];
        SetofOptions: {
          from: '*';
          to: 'tournament_sorted';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
    };
    Enums: {
      country_code: 'CZ' | 'DE' | 'HU' | 'PL' | 'NL' | 'GB' | 'FR';
      player_sex: 'male' | 'female';
    };
    CompositeTypes: {
      player_sorted: {
        id: number | null;
        first_name: string | null;
        surname_prefix: string | null;
        surname: string | null;
        surname_suffix: string | null;
        nationality: Database['public']['Enums']['country_code'] | null;
        sex: Database['public']['Enums']['player_sex'] | null;
        sort_position: number | null;
        rank: number | null;
        points: number | null;
      };
      tournament_sorted: {
        id: number | null;
        name: string | null;
        host_country: Database['public']['Enums']['country_code'] | null;
        start_date: string | null;
        end_date: string | null;
        name_position: number | null;
        date_position: number | null;
      };
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      country_code: ['CZ', 'DE', 'HU', 'PL', 'NL', 'GB', 'FR'],
      player_sex: ['male', 'female'],
    },
  },
} as const;
