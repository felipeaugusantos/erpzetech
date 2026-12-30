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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      aceites_legais: {
        Row: {
          aceito_em: string
          id: string
          tenant_id: string | null
          user_id: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          id?: string
          tenant_id?: string | null
          user_id: string
          versao: string
        }
        Update: {
          aceito_em?: string
          id?: string
          tenant_id?: string | null
          user_id?: string
          versao?: string
        }
        Relationships: [
          {
            foreignKeyName: "aceites_legais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          created_at: string
          entidade: string
          entidade_id: string | null
          id: string
          operacao: string
          tenant_id: string
          usuario_id: string | null
          valor_anterior: Json | null
          valor_novo: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entidade: string
          entidade_id?: string | null
          id?: string
          operacao: string
          tenant_id: string
          usuario_id?: string | null
          valor_anterior?: Json | null
          valor_novo?: Json | null
        }
        Update: {
          created_at?: string
          entidade?: string
          entidade_id?: string | null
          id?: string
          operacao?: string
          tenant_id?: string
          usuario_id?: string | null
          valor_anterior?: Json | null
          valor_novo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_drive_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          connection_key_ciphertext: string | null
          erro: string | null
          lease_expira: string | null
          lease_id: string | null
          nonce_expira: string | null
          nonce_hash: string | null
          pasta_id: string | null
          reconectar: boolean
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          connection_key_ciphertext?: string | null
          erro?: string | null
          lease_expira?: string | null
          lease_id?: string | null
          nonce_expira?: string | null
          nonce_hash?: string | null
          pasta_id?: string | null
          reconectar?: boolean
          tenant_id: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          connection_key_ciphertext?: string | null
          erro?: string | null
          lease_expira?: string | null
          lease_id?: string | null
          nonce_expira?: string | null
          nonce_hash?: string | null
          pasta_id?: string | null
          reconectar?: boolean
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "backup_drive_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_drive_execucoes: {
        Row: {
          arquivo_id: string | null
          concluido_em: string | null
          dia: string
          erro: string | null
          id: string
          md5: string | null
          situacao: string
          tamanho: number | null
          tenant_id: string
          tentativas: number
          tipos: string[]
        }
        ComputedFields: never
        Insert: {
          arquivo_id?: string | null
          concluido_em?: string | null
          dia: string
          erro?: string | null
          id?: string
          md5?: string | null
          situacao?: string
          tamanho?: number | null
          tenant_id: string
          tentativas?: number
          tipos: string[]
        }
        Update: {
          arquivo_id?: string | null
          concluido_em?: string | null
          dia?: string
          erro?: string | null
          id?: string
          md5?: string | null
          situacao?: string
          tamanho?: number | null
          tenant_id?: string
          tentativas?: number
          tipos?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "backup_drive_execucoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_execucoes: {
        Row: {
          caminho: string | null
          concluido_em: string | null
          dia: string
          erro: string | null
          expirado_em: string | null
          id: string
          iniciado_em: string
          linhas: number | null
          situacao: string
          tabelas: number | null
          tamanho: number | null
          tenant_id: string
          tipos: string[]
        }
        ComputedFields: never
        Insert: {
          caminho?: string | null
          concluido_em?: string | null
          dia: string
          erro?: string | null
          expirado_em?: string | null
          id?: string
          iniciado_em?: string
          linhas?: number | null
          situacao?: string
          tabelas?: number | null
          tamanho?: number | null
          tenant_id: string
          tipos?: string[]
        }
        Update: {
          caminho?: string | null
          concluido_em?: string | null
          dia?: string
          erro?: string | null
          expirado_em?: string | null
          id?: string
          iniciado_em?: string
          linhas?: number | null
          situacao?: string
          tabelas?: number | null
          tamanho?: number | null
          tenant_id?: string
          tipos?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "backup_execucoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      banco_extrato_linhas: {
        Row: {
          arquivo: string | null
          conta_id: string
          created_at: string
          data: string
          descricao: string
          documento: string | null
          fitid: string
          id: string
          movimento_id: string | null
          situacao: string
          tenant_id: string
          usuario_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          conta_id: string
          created_at?: string
          data: string
          descricao: string
          documento?: string | null
          fitid: string
          id?: string
          movimento_id?: string | null
          situacao?: string
          tenant_id?: string
          usuario_id?: string | null
          valor: number
        }
        Update: {
          arquivo?: string | null
          conta_id?: string
          created_at?: string
          data?: string
          descricao?: string
          documento?: string | null
          fitid?: string
          id?: string
          movimento_id?: string | null
          situacao?: string
          tenant_id?: string
          usuario_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "banco_extrato_linhas_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banco_extrato_linhas_movimento_id_fkey"
            columns: ["movimento_id"]
            isOneToOne: false
            referencedRelation: "banco_movimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banco_extrato_linhas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      banco_movimentos: {
        Row: {
          categoria: string | null
          conciliado: boolean
          conciliado_em: string | null
          conta_destino_id: string | null
          conta_id: string
          created_at: string
          data: string
          descricao: string
          documento: string | null
          forma: string | null
          id: string
          origem: string
          origem_id: string | null
          tenant_id: string
          tipo: string
          usuario_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          conciliado?: boolean
          conciliado_em?: string | null
          conta_destino_id?: string | null
          conta_id: string
          created_at?: string
          data?: string
          descricao: string
          documento?: string | null
          forma?: string | null
          id?: string
          origem?: string
          origem_id?: string | null
          tenant_id?: string
          tipo: string
          usuario_id?: string | null
          valor: number
        }
        Update: {
          categoria?: string | null
          conciliado?: boolean
          conciliado_em?: string | null
          conta_destino_id?: string | null
          conta_id?: string
          created_at?: string
          data?: string
          descricao?: string
          documento?: string | null
          forma?: string | null
          id?: string
          origem?: string
          origem_id?: string | null
          tenant_id?: string
          tipo?: string
          usuario_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "banco_movimentos_conta_destino_id_fkey"
            columns: ["conta_destino_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banco_movimentos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      bulario_favoritos: {
        Row: {
          created_at: string
          criado_por: string | null
          dose: string | null
          id: string
          medicamento_id: string
          tenant_id: string
          updated_at: string
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          dose?: string | null
          id?: string
          medicamento_id: string
          tenant_id?: string
          updated_at?: string
          validade?: string | null
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          dose?: string | null
          id?: string
          medicamento_id?: string
          tenant_id?: string
          updated_at?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bulario_favoritos_medicamento_id_fkey"
            columns: ["medicamento_id"]
            isOneToOne: false
            referencedRelation: "bulario_medicamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulario_favoritos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      bulario_medicamentos: {
        Row: {
          atualizado_em: string
          busca: string | null
          chave: string
          classificacao: string | null
          especies: string | null
          extras: NonNullable<Json>
          fabricante: string | null
          id: string
          nome: string
          principio_ativo: string | null
          registro: string | null
          situacao: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          busca?: never
          chave: string
          classificacao?: string | null
          especies?: string | null
          extras?: NonNullable<Json>
          fabricante?: string | null
          id?: string
          nome: string
          principio_ativo?: string | null
          registro?: string | null
          situacao?: string | null
        }
        Update: {
          atualizado_em?: string
          busca?: never
          chave?: string
          classificacao?: string | null
          especies?: string | null
          extras?: NonNullable<Json>
          fabricante?: string | null
          id?: string
          nome?: string
          principio_ativo?: string | null
          registro?: string | null
          situacao?: string | null
        }
        Relationships: []
      }
      bulario_notas: {
        Row: {
          apresentacoes: string | null
          created_at: string
          doses: string | null
          id: string
          indicacoes: string | null
          interacoes: string | null
          medicamento_id: string
          observacoes: string | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          apresentacoes?: string | null
          created_at?: string
          doses?: string | null
          id?: string
          indicacoes?: string | null
          interacoes?: string | null
          medicamento_id: string
          observacoes?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          apresentacoes?: string | null
          created_at?: string
          doses?: string | null
          id?: string
          indicacoes?: string | null
          interacoes?: string | null
          medicamento_id?: string
          observacoes?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bulario_notas_medicamento_id_fkey"
            columns: ["medicamento_id"]
            isOneToOne: false
            referencedRelation: "bulario_medicamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulario_notas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      caixa_movimentos: {
        Row: {
          caixa_id: string
          created_at: string
          deposito_id: string | null
          descricao: string | null
          forma_pagamento: Database["public"]["Enums"]["forma_pagamento"] | null
          id: string
          pedido_id: string | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["caixa_mov_tipo"]
          usuario_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          caixa_id: string
          created_at?: string
          deposito_id?: string | null
          descricao?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["forma_pagamento"]
            | null
          id?: string
          pedido_id?: string | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["caixa_mov_tipo"]
          usuario_id?: string | null
          valor: number
        }
        Update: {
          caixa_id?: string
          created_at?: string
          deposito_id?: string | null
          descricao?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["forma_pagamento"]
            | null
          id?: string
          pedido_id?: string | null
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["caixa_mov_tipo"]
          usuario_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "caixa_movimentos_caixa_id_fkey"
            columns: ["caixa_id"]
            isOneToOne: false
            referencedRelation: "caixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      caixas: {
        Row: {
          aberto_em: string
          aberto_por: string | null
          created_at: string
          diferenca: number | null
          fechado_em: string | null
          fechado_por: string | null
          filial_id: string | null
          id: string
          numero: number | null
          observacao: string | null
          situacao: Database["public"]["Enums"]["caixa_situacao"]
          tenant_id: string
          updated_at: string
          valor_abertura: number
          valor_esperado: number | null
          valor_informado: number | null
        }
        ComputedFields: never
        Insert: {
          aberto_em?: string
          aberto_por?: string | null
          created_at?: string
          diferenca?: number | null
          fechado_em?: string | null
          fechado_por?: string | null
          filial_id?: string | null
          id?: string
          numero?: number | null
          observacao?: string | null
          situacao?: Database["public"]["Enums"]["caixa_situacao"]
          tenant_id: string
          updated_at?: string
          valor_abertura?: number
          valor_esperado?: number | null
          valor_informado?: number | null
        }
        Update: {
          aberto_em?: string
          aberto_por?: string | null
          created_at?: string
          diferenca?: number | null
          fechado_em?: string | null
          fechado_por?: string | null
          filial_id?: string | null
          id?: string
          numero?: number | null
          observacao?: string | null
          situacao?: Database["public"]["Enums"]["caixa_situacao"]
          tenant_id?: string
          updated_at?: string
          valor_abertura?: number
          valor_esperado?: number | null
          valor_informado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "caixas_aberto_por_fkey"
            columns: ["aberto_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixas_fechado_por_fkey"
            columns: ["fechado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixas_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cardapio_cardapio_itens: {
        Row: {
          cardapio_id: string
          item_id: string
          ordem: number | null
          preco: number | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          cardapio_id: string
          item_id: string
          ordem?: number | null
          preco?: number | null
          tenant_id: string
        }
        Update: {
          cardapio_id?: string
          item_id?: string
          ordem?: number | null
          preco?: number | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cardapio_cardapio_itens_cardapio_fk"
            columns: ["cardapio_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "cardapios"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_cardapio_itens_item_fk"
            columns: ["item_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "cardapio_itens"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_cardapio_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cardapio_categorias: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          ordem: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cardapio_categorias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cardapio_ficha: {
        Row: {
          created_at: string
          id: string
          item_id: string | null
          opcao_id: string | null
          perda_percentual: number
          produto_id: string
          quantidade: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id?: string | null
          opcao_id?: string | null
          perda_percentual?: number
          produto_id: string
          quantidade: number
          tenant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string | null
          opcao_id?: string | null
          perda_percentual?: number
          produto_id?: string
          quantidade?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cardapio_ficha_item_fk"
            columns: ["item_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "cardapio_itens"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_ficha_opcao_fk"
            columns: ["opcao_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "cardapio_opcoes"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_ficha_produto_fk"
            columns: ["produto_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_ficha_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cardapio_grupos: {
        Row: {
          id: string
          item_id: string
          max_escolhas: number
          nome: string
          obrigatorio: boolean
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id: string
          max_escolhas?: number
          nome: string
          obrigatorio?: boolean
          tenant_id: string
        }
        Update: {
          id?: string
          item_id?: string
          max_escolhas?: number
          nome?: string
          obrigatorio?: boolean
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cardapio_grupos_item_fk"
            columns: ["item_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "cardapio_itens"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_grupos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cardapio_itens: {
        Row: {
          ativo: boolean
          categoria_id: string | null
          codigo_externo: string | null
          created_at: string
          custo_embalagem: number
          custo_gas: number
          custo_mao_obra: number
          descricao: string | null
          estacao: string
          foto_path: string | null
          id: string
          interno: boolean
          nome: string
          ordem: number
          preco: number
          preco_ifood: number | null
          produto_id: string | null
          tara_id: string | null
          tempo_preparo_min: number | null
          tenant_id: string
          updated_at: string
          venda_por_peso: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria_id?: string | null
          codigo_externo?: string | null
          created_at?: string
          custo_embalagem?: number
          custo_gas?: number
          custo_mao_obra?: number
          descricao?: string | null
          estacao?: string
          foto_path?: string | null
          id?: string
          interno?: boolean
          nome: string
          ordem?: number
          preco?: number
          preco_ifood?: number | null
          produto_id?: string | null
          tara_id?: string | null
          tempo_preparo_min?: number | null
          tenant_id: string
          updated_at?: string
          venda_por_peso?: boolean
        }
        Update: {
          ativo?: boolean
          categoria_id?: string | null
          codigo_externo?: string | null
          created_at?: string
          custo_embalagem?: number
          custo_gas?: number
          custo_mao_obra?: number
          descricao?: string | null
          estacao?: string
          foto_path?: string | null
          id?: string
          interno?: boolean
          nome?: string
          ordem?: number
          preco?: number
          preco_ifood?: number | null
          produto_id?: string | null
          tara_id?: string | null
          tempo_preparo_min?: number | null
          tenant_id?: string
          updated_at?: string
          venda_por_peso?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cardapio_itens_categoria_fk"
            columns: ["categoria_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "cardapio_categorias"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_itens_produto_fk"
            columns: ["produto_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_itens_tara_fk"
            columns: ["tara_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "restaurante_taras"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cardapio_opcoes: {
        Row: {
          ativo: boolean
          grupo_id: string
          id: string
          nome: string
          preco_adicional: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          grupo_id: string
          id?: string
          nome: string
          preco_adicional?: number
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          grupo_id?: string
          id?: string
          nome?: string
          preco_adicional?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cardapio_opcoes_grupo_fk"
            columns: ["grupo_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "cardapio_grupos"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "cardapio_opcoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cardapios: {
        Row: {
          ativo: boolean
          created_at: string
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          nome: string
          ordem: number
          padrao: boolean
          tenant_id: string
          uso_delivery: boolean
          uso_ifood: boolean
          uso_online: boolean
          uso_salao: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          nome: string
          ordem?: number
          padrao?: boolean
          tenant_id: string
          uso_delivery?: boolean
          uso_ifood?: boolean
          uso_online?: boolean
          uso_salao?: boolean
        }
        Update: {
          ativo?: boolean
          created_at?: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          nome?: string
          ordem?: number
          padrao?: boolean
          tenant_id?: string
          uso_delivery?: boolean
          uso_ifood?: boolean
          uso_online?: boolean
          uso_salao?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cardapios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          parent_id: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          parent_id?: string | null
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          parent_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "categorias_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categorias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          aceita_mensagens: boolean
          ativo: boolean
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnpj: string | null
          codigo_municipio: string | null
          complemento: string | null
          contato_alterado_em: string | null
          contato_alterado_por: string | null
          cpf: string | null
          created_at: string
          deleted_at: string | null
          desconto_maximo: number
          email: string | null
          empresa_id: string | null
          endereco: string | null
          estado: string | null
          filial_id: string | null
          id: string
          inscricao_estadual: string | null
          limite_credito: number
          nome: string
          nome_fantasia: string | null
          numero: string | null
          observacoes: string | null
          prazo_padrao_dias: number
          profissional_id: string | null
          saldo_utilizado: number
          tabela_preco_id: string | null
          telefone: string | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["pessoa_tipo"]
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          aceita_mensagens?: boolean
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          codigo_municipio?: string | null
          complemento?: string | null
          contato_alterado_em?: string | null
          contato_alterado_por?: string | null
          cpf?: string | null
          created_at?: string
          deleted_at?: string | null
          desconto_maximo?: number
          email?: string | null
          empresa_id?: string | null
          endereco?: string | null
          estado?: string | null
          filial_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          limite_credito?: number
          nome: string
          nome_fantasia?: string | null
          numero?: string | null
          observacoes?: string | null
          prazo_padrao_dias?: number
          profissional_id?: string | null
          saldo_utilizado?: number
          tabela_preco_id?: string | null
          telefone?: string | null
          tenant_id: string
          tipo?: Database["public"]["Enums"]["pessoa_tipo"]
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          aceita_mensagens?: boolean
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          codigo_municipio?: string | null
          complemento?: string | null
          contato_alterado_em?: string | null
          contato_alterado_por?: string | null
          cpf?: string | null
          created_at?: string
          deleted_at?: string | null
          desconto_maximo?: number
          email?: string | null
          empresa_id?: string | null
          endereco?: string | null
          estado?: string | null
          filial_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          limite_credito?: number
          nome?: string
          nome_fantasia?: string | null
          numero?: string | null
          observacoes?: string | null
          prazo_padrao_dias?: number
          profissional_id?: string | null
          saldo_utilizado?: number
          tabela_preco_id?: string | null
          telefone?: string | null
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["pessoa_tipo"]
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_tabela_preco_id_fkey"
            columns: ["tabela_preco_id"]
            isOneToOne: false
            referencedRelation: "tabelas_preco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_acessos: {
        Row: {
          acao: string
          anexo_id: string | null
          atendimento_id: string | null
          created_at: string
          id: string
          pet_id: string
          profile_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          anexo_id?: string | null
          atendimento_id?: string | null
          created_at?: string
          id?: string
          pet_id: string
          profile_id?: string
          tenant_id?: string
        }
        Update: {
          acao?: string
          anexo_id?: string | null
          atendimento_id?: string | null
          created_at?: string
          id?: string
          pet_id?: string
          profile_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinica_acessos_anexo_id_fkey"
            columns: ["anexo_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_anexos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_acessos_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "pet_atendimentos_clinicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_acessos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_acessos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_cadastros_rapidos: {
        Row: {
          chave: string
          cliente_id: string
          created_at: string
          criado_por: string
          pet_id: string
          possivel_duplicado_de: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          cliente_id: string
          created_at?: string
          criado_por?: string
          pet_id: string
          possivel_duplicado_de?: string | null
          tenant_id?: string
        }
        Update: {
          chave?: string
          cliente_id?: string
          created_at?: string
          criado_por?: string
          pet_id?: string
          possivel_duplicado_de?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinica_cadastros_rapidos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_cadastros_rapidos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_cadastros_rapidos_possivel_duplicado_de_fkey"
            columns: ["possivel_duplicado_de"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_cadastros_rapidos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_documento_sequencias: {
        Row: {
          ano: number
          tenant_id: string
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          tenant_id: string
          ultimo: number
        }
        Update: {
          ano?: number
          tenant_id?: string
          ultimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "clinica_documento_sequencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_exames_exclusoes: {
        Row: {
          data_coleta: string | null
          exame_id: string
          excluido_em: string
          id: string
          motivo: string
          nome: string
          pet_id: string
          situacao: string
          tenant_id: string
          transacao: string
          usuario_id: string
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          data_coleta?: string | null
          exame_id: string
          excluido_em?: string
          id?: string
          motivo: string
          nome: string
          pet_id: string
          situacao: string
          tenant_id: string
          transacao?: string
          usuario_id: string
          veterinario_id: string
        }
        Update: {
          data_coleta?: string | null
          exame_id?: string
          excluido_em?: string
          id?: string
          motivo?: string
          nome?: string
          pet_id?: string
          situacao?: string
          tenant_id?: string
          transacao?: string
          usuario_id?: string
          veterinario_id?: string
        }
        Relationships: []
      }
      clinica_exames_limpeza: {
        Row: {
          caminho: string
          concluido_em: string | null
          erro: string | null
          exclusao_id: string
          id: string
          tenant_id: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          caminho: string
          concluido_em?: string | null
          erro?: string | null
          exclusao_id: string
          id?: string
          tenant_id: string
          tentativas?: number
        }
        Update: {
          caminho?: string
          concluido_em?: string | null
          erro?: string | null
          exclusao_id?: string
          id?: string
          tenant_id?: string
          tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "clinica_exames_limpeza_exclusao_id_fkey"
            columns: ["exclusao_id"]
            isOneToOne: false
            referencedRelation: "clinica_exames_exclusoes"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_fila: {
        Row: {
          agendamento_id: string | null
          chamado_em: string | null
          chegada_em: string
          created_at: string
          encerrado_em: string | null
          gravidade: string
          id: string
          observacoes: string | null
          pet_id: string
          profissional_id: string | null
          queixa: string | null
          registrado_por: string | null
          situacao: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          chamado_em?: string | null
          chegada_em?: string
          created_at?: string
          encerrado_em?: string | null
          gravidade?: string
          id?: string
          observacoes?: string | null
          pet_id: string
          profissional_id?: string | null
          queixa?: string | null
          registrado_por?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          agendamento_id?: string | null
          chamado_em?: string | null
          chegada_em?: string
          created_at?: string
          encerrado_em?: string | null
          gravidade?: string
          id?: string
          observacoes?: string | null
          pet_id?: string
          profissional_id?: string | null
          queixa?: string | null
          registrado_por?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinica_fila_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "pet_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_fila_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_fila_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_fila_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_operacoes_offline: {
        Row: {
          chave: string
          created_at: string
          profile_id: string
          resultado: NonNullable<Json>
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          profile_id?: string
          resultado: NonNullable<Json>
          tenant_id?: string
          tipo: string
        }
        Update: {
          chave?: string
          created_at?: string
          profile_id?: string
          resultado?: NonNullable<Json>
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinica_operacoes_offline_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_preferencias: {
        Row: {
          importacao_exame: string
          proxima_consulta: boolean
          secoes_ocultas: string[]
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          importacao_exame?: string
          proxima_consulta?: boolean
          secoes_ocultas?: string[]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          importacao_exame?: string
          proxima_consulta?: boolean
          secoes_ocultas?: string[]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinica_preferencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_wa_campanha_envios: {
        Row: {
          campanha_id: string
          cliente_id: string
          created_at: string
          criado_por: string
          erro: string | null
          id: string
          id_externo: string | null
          numero: string
          situacao: string
          tenant_id: string
          texto: string
          tutor: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campanha_id: string
          cliente_id: string
          created_at?: string
          criado_por: string
          erro?: string | null
          id?: string
          id_externo?: string | null
          numero: string
          situacao?: string
          tenant_id: string
          texto: string
          tutor: string
          updated_at?: string
        }
        Update: {
          campanha_id?: string
          cliente_id?: string
          created_at?: string
          criado_por?: string
          erro?: string | null
          id?: string
          id_externo?: string | null
          numero?: string
          situacao?: string
          tenant_id?: string
          texto?: string
          tutor?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinica_wa_campanha_envios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinica_wa_campanha_envios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_wa_campanha_modelos: {
        Row: {
          aprovado_por: string
          ativo: boolean
          created_at: string
          id: string
          tenant_id: string
          texto: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_por?: string
          ativo?: boolean
          created_at?: string
          id?: string
          tenant_id?: string
          texto: string
          titulo: string
          updated_at?: string
        }
        Update: {
          aprovado_por?: string
          ativo?: boolean
          created_at?: string
          id?: string
          tenant_id?: string
          texto?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      clinica_wa_teste_status: {
        Row: {
          id_externo: string
          recebido_em: string
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          id_externo: string
          recebido_em?: string
          status: string
          tenant_id: string
        }
        Update: {
          id_externo?: string
          recebido_em?: string
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinica_wa_teste_status_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinica_wa_testes: {
        Row: {
          created_at: string
          criado_por: string
          erro: string | null
          id: string
          id_externo: string | null
          modelo: string
          numero: string
          situacao: string
          tenant_id: string
          texto: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por: string
          erro?: string | null
          id: string
          id_externo?: string | null
          modelo: string
          numero: string
          situacao?: string
          tenant_id: string
          texto: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string
          erro?: string | null
          id?: string
          id_externo?: string | null
          modelo?: string
          numero?: string
          situacao?: string
          tenant_id?: string
          texto?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinica_wa_testes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cobranca_config: {
        Row: {
          ambiente: string
          api_key: string | null
          ativo: boolean
          created_at: string
          provedor: string
          tenant_id: string
          updated_at: string
          webhook_token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente?: string
          api_key?: string | null
          ativo?: boolean
          created_at?: string
          provedor?: string
          tenant_id: string
          updated_at?: string
          webhook_token_hash?: string | null
        }
        Update: {
          ambiente?: string
          api_key?: string | null
          ativo?: boolean
          created_at?: string
          provedor?: string
          tenant_id?: string
          updated_at?: string
          webhook_token_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cobranca_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cobrancas: {
        Row: {
          alerta: string | null
          baixa_id: string | null
          codigo_barras: string | null
          conta_receber_id: string
          created_at: string
          criada_por: string | null
          id: string
          linha_digitavel: string | null
          pago_em: string | null
          pix_copia_cola: string | null
          provedor: string
          provedor_id: string
          situacao: string
          tenant_id: string
          tipo: string
          updated_at: string
          url_boleto: string | null
          valor: number
          valor_pago: number | null
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          alerta?: string | null
          baixa_id?: string | null
          codigo_barras?: string | null
          conta_receber_id: string
          created_at?: string
          criada_por?: string | null
          id?: string
          linha_digitavel?: string | null
          pago_em?: string | null
          pix_copia_cola?: string | null
          provedor: string
          provedor_id: string
          situacao?: string
          tenant_id: string
          tipo: string
          updated_at?: string
          url_boleto?: string | null
          valor: number
          valor_pago?: number | null
          vencimento: string
        }
        Update: {
          alerta?: string | null
          baixa_id?: string | null
          codigo_barras?: string | null
          conta_receber_id?: string
          created_at?: string
          criada_por?: string | null
          id?: string
          linha_digitavel?: string | null
          pago_em?: string | null
          pix_copia_cola?: string | null
          provedor?: string
          provedor_id?: string
          situacao?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
          url_boleto?: string | null
          valor?: number
          valor_pago?: number | null
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "cobrancas_baixa_id_fkey"
            columns: ["baixa_id"]
            isOneToOne: false
            referencedRelation: "financeiro_baixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comanda_itens: {
        Row: {
          cancelado_em: string | null
          cancelado_por: string | null
          cardapio_item_id: string
          comanda_id: string
          created_at: string
          entregue_em: string | null
          enviado_em: string | null
          estacao: string
          id: string
          lancado_por: string | null
          motivo_cancelamento: string | null
          nome: string
          observacao: string | null
          opcoes: NonNullable<Json>
          pagante: string | null
          pago_em: string | null
          peso_bruto_g: number | null
          peso_liquido_g: number | null
          preco_unitario: number
          pronto_em: string | null
          quantidade: number
          situacao: string
          tara_g: number | null
          tenant_id: string
          teto_buffet: boolean
          total: number
        }
        ComputedFields: never
        Insert: {
          cancelado_em?: string | null
          cancelado_por?: string | null
          cardapio_item_id: string
          comanda_id: string
          created_at?: string
          entregue_em?: string | null
          enviado_em?: string | null
          estacao: string
          id?: string
          lancado_por?: string | null
          motivo_cancelamento?: string | null
          nome: string
          observacao?: string | null
          opcoes?: NonNullable<Json>
          pagante?: string | null
          pago_em?: string | null
          peso_bruto_g?: number | null
          peso_liquido_g?: number | null
          preco_unitario: number
          pronto_em?: string | null
          quantidade: number
          situacao?: string
          tara_g?: number | null
          tenant_id: string
          teto_buffet?: boolean
          total: number
        }
        Update: {
          cancelado_em?: string | null
          cancelado_por?: string | null
          cardapio_item_id?: string
          comanda_id?: string
          created_at?: string
          entregue_em?: string | null
          enviado_em?: string | null
          estacao?: string
          id?: string
          lancado_por?: string | null
          motivo_cancelamento?: string | null
          nome?: string
          observacao?: string | null
          opcoes?: NonNullable<Json>
          pagante?: string | null
          pago_em?: string | null
          peso_bruto_g?: number | null
          peso_liquido_g?: number | null
          preco_unitario?: number
          pronto_em?: string | null
          quantidade?: number
          situacao?: string
          tara_g?: number | null
          tenant_id?: string
          teto_buffet?: boolean
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "comanda_itens_cardapio_fk"
            columns: ["cardapio_item_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "cardapio_itens"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "comanda_itens_comanda_fk"
            columns: ["comanda_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "comandas"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "comanda_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comanda_pagamentos: {
        Row: {
          comanda_id: string
          created_at: string
          credito: boolean
          forma: Database["public"]["Enums"]["forma_pagamento"]
          id: string
          observacao: string | null
          pagante: string | null
          parcial: boolean
          tenant_id: string
          usuario_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          comanda_id: string
          created_at?: string
          credito?: boolean
          forma: Database["public"]["Enums"]["forma_pagamento"]
          id?: string
          observacao?: string | null
          pagante?: string | null
          parcial?: boolean
          tenant_id: string
          usuario_id?: string | null
          valor: number
        }
        Update: {
          comanda_id?: string
          created_at?: string
          credito?: boolean
          forma?: Database["public"]["Enums"]["forma_pagamento"]
          id?: string
          observacao?: string | null
          pagante?: string | null
          parcial?: boolean
          tenant_id?: string
          usuario_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "comanda_pagamentos_comanda_fk"
            columns: ["comanda_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "comandas"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "comanda_pagamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comandas: {
        Row: {
          aberta_em: string
          caixa_id: string | null
          canal: string
          cliente_nome: string | null
          codigo_externo: string | null
          couvert: number
          couvert_por_pessoa: number
          created_at: string
          desconto: number
          entrega_bairro: string | null
          entrega_endereco: string | null
          entrega_pagamento: string | null
          entrega_referencia: string | null
          entrega_situacao: string | null
          entrega_telefone: string | null
          entrega_troco_para: number | null
          entregador: string | null
          entregador_id: string | null
          entregador_repasse: number | null
          entregue_cliente_em: string | null
          fechada_em: string | null
          fechada_por: string | null
          filial_id: string | null
          garcom_id: string | null
          id: string
          mesa_id: string | null
          motivo_cancelamento: string | null
          numero: number
          observacao: string | null
          offline_id: string | null
          pessoas: number | null
          pessoas_pagas: number
          saiu_em: string | null
          senha: number | null
          senha_data: string | null
          situacao: string
          subtotal: number
          taxa_servico: number
          taxa_servico_percentual: number
          tenant_id: string
          tipo: string
          total: number
          unida_em_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aberta_em?: string
          caixa_id?: string | null
          canal?: string
          cliente_nome?: string | null
          codigo_externo?: string | null
          couvert?: number
          couvert_por_pessoa?: number
          created_at?: string
          desconto?: number
          entrega_bairro?: string | null
          entrega_endereco?: string | null
          entrega_pagamento?: string | null
          entrega_referencia?: string | null
          entrega_situacao?: string | null
          entrega_telefone?: string | null
          entrega_troco_para?: number | null
          entregador?: string | null
          entregador_id?: string | null
          entregador_repasse?: number | null
          entregue_cliente_em?: string | null
          fechada_em?: string | null
          fechada_por?: string | null
          filial_id?: string | null
          garcom_id?: string | null
          id?: string
          mesa_id?: string | null
          motivo_cancelamento?: string | null
          numero: number
          observacao?: string | null
          offline_id?: string | null
          pessoas?: number | null
          pessoas_pagas?: number
          saiu_em?: string | null
          senha?: number | null
          senha_data?: string | null
          situacao?: string
          subtotal?: number
          taxa_servico?: number
          taxa_servico_percentual?: number
          tenant_id: string
          tipo?: string
          total?: number
          unida_em_id?: string | null
          updated_at?: string
        }
        Update: {
          aberta_em?: string
          caixa_id?: string | null
          canal?: string
          cliente_nome?: string | null
          codigo_externo?: string | null
          couvert?: number
          couvert_por_pessoa?: number
          created_at?: string
          desconto?: number
          entrega_bairro?: string | null
          entrega_endereco?: string | null
          entrega_pagamento?: string | null
          entrega_referencia?: string | null
          entrega_situacao?: string | null
          entrega_telefone?: string | null
          entrega_troco_para?: number | null
          entregador?: string | null
          entregador_id?: string | null
          entregador_repasse?: number | null
          entregue_cliente_em?: string | null
          fechada_em?: string | null
          fechada_por?: string | null
          filial_id?: string | null
          garcom_id?: string | null
          id?: string
          mesa_id?: string | null
          motivo_cancelamento?: string | null
          numero?: number
          observacao?: string | null
          offline_id?: string | null
          pessoas?: number | null
          pessoas_pagas?: number
          saiu_em?: string | null
          senha?: number | null
          senha_data?: string | null
          situacao?: string
          subtotal?: number
          taxa_servico?: number
          taxa_servico_percentual?: number
          tenant_id?: string
          tipo?: string
          total?: number
          unida_em_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comandas_caixa_fk"
            columns: ["caixa_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "caixas"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "comandas_entregador_id_fkey"
            columns: ["entregador_id"]
            isOneToOne: false
            referencedRelation: "restaurante_entregadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comandas_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "comandas_garcom_id_fkey"
            columns: ["garcom_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comandas_mesa_fk"
            columns: ["mesa_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "mesas"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "comandas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comissoes: {
        Row: {
          base: string
          created_at: string
          forma_pagamento: string | null
          id: string
          observacao: string | null
          pago_em: string | null
          pedido_id: string | null
          percentual: number
          situacao: string
          tenant_id: string
          updated_at: string
          valor: number
          valor_base: number
          valor_custo: number
          valor_venda: number
          vendedor_id: string
        }
        ComputedFields: never
        Insert: {
          base?: string
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          observacao?: string | null
          pago_em?: string | null
          pedido_id?: string | null
          percentual?: number
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor?: number
          valor_base?: number
          valor_custo?: number
          valor_venda?: number
          vendedor_id: string
        }
        Update: {
          base?: string
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          observacao?: string | null
          pago_em?: string | null
          pedido_id?: string | null
          percentual?: number
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor?: number
          valor_base?: number
          valor_custo?: number
          valor_venda?: number
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comissoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_cotacao_itens: {
        Row: {
          compra_item_id: string
          cotacao_id: string
          created_at: string
          custo_unitario: number
          id: string
          observacao: string | null
          produto_id: string
          quantidade: number
          tenant_id: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          compra_item_id: string
          cotacao_id: string
          created_at?: string
          custo_unitario?: number
          id?: string
          observacao?: string | null
          produto_id: string
          quantidade?: number
          tenant_id: string
          total?: number
          updated_at?: string
        }
        Update: {
          compra_item_id?: string
          cotacao_id?: string
          created_at?: string
          custo_unitario?: number
          id?: string
          observacao?: string | null
          produto_id?: string
          quantidade?: number
          tenant_id?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compra_cotacao_itens_compra_item_id_fkey"
            columns: ["compra_item_id"]
            isOneToOne: false
            referencedRelation: "compra_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_cotacao_itens_cotacao_id_fkey"
            columns: ["cotacao_id"]
            isOneToOne: false
            referencedRelation: "compra_cotacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_cotacao_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_cotacao_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_cotacoes: {
        Row: {
          compra_id: string
          condicao_pagamento: string | null
          created_at: string
          escolhida: boolean
          fornecedor_id: string
          id: string
          observacao: string | null
          prazo_entrega_dias: number | null
          tenant_id: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          compra_id: string
          condicao_pagamento?: string | null
          created_at?: string
          escolhida?: boolean
          fornecedor_id: string
          id?: string
          observacao?: string | null
          prazo_entrega_dias?: number | null
          tenant_id: string
          valor_total?: number
        }
        Update: {
          compra_id?: string
          condicao_pagamento?: string | null
          created_at?: string
          escolhida?: boolean
          fornecedor_id?: string
          id?: string
          observacao?: string | null
          prazo_entrega_dias?: number | null
          tenant_id?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "compra_cotacoes_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_cotacoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_cotacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_ctes: {
        Row: {
          chave: string | null
          compra_id: string
          conta_pagar_id: string | null
          created_at: string
          criado_por: string | null
          emissao: string | null
          icms: number
          id: string
          numero: string | null
          serie: string | null
          tenant_id: string
          transportadora_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          chave?: string | null
          compra_id: string
          conta_pagar_id?: string | null
          created_at?: string
          criado_por?: string | null
          emissao?: string | null
          icms?: number
          id?: string
          numero?: string | null
          serie?: string | null
          tenant_id: string
          transportadora_id?: string | null
          valor: number
        }
        Update: {
          chave?: string | null
          compra_id?: string
          conta_pagar_id?: string | null
          created_at?: string
          criado_por?: string | null
          emissao?: string | null
          icms?: number
          id?: string
          numero?: string | null
          serie?: string | null
          tenant_id?: string
          transportadora_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "compra_ctes_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_ctes_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_ctes_transportadora_id_fkey"
            columns: ["transportadora_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_devolucao_itens: {
        Row: {
          compra_item_id: string
          custo_unitario: number
          devolucao_id: string
          id: string
          produto_id: string
          quantidade: number
          tenant_id: string
          total: number
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          compra_item_id: string
          custo_unitario?: number
          devolucao_id: string
          id?: string
          produto_id: string
          quantidade: number
          tenant_id: string
          total?: number
          unidade?: string | null
        }
        Update: {
          compra_item_id?: string
          custo_unitario?: number
          devolucao_id?: string
          id?: string
          produto_id?: string
          quantidade?: number
          tenant_id?: string
          total?: number
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compra_devolucao_itens_compra_item_id_fkey"
            columns: ["compra_item_id"]
            isOneToOne: false
            referencedRelation: "compra_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_devolucao_itens_devolucao_id_fkey"
            columns: ["devolucao_id"]
            isOneToOne: false
            referencedRelation: "compra_devolucoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_devolucao_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_devolucao_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_devolucoes: {
        Row: {
          compra_id: string
          created_at: string
          deposito_id: string
          empresa_id: string | null
          filial_id: string | null
          fornecedor_id: string | null
          id: string
          modo: string
          motivo: string | null
          nfe_id: string | null
          numero: number
          tenant_id: string
          usuario_id: string | null
          valor_abatido: number
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          compra_id: string
          created_at?: string
          deposito_id: string
          empresa_id?: string | null
          filial_id?: string | null
          fornecedor_id?: string | null
          id?: string
          modo?: string
          motivo?: string | null
          nfe_id?: string | null
          numero: number
          tenant_id: string
          usuario_id?: string | null
          valor_abatido?: number
          valor_total?: number
        }
        Update: {
          compra_id?: string
          created_at?: string
          deposito_id?: string
          empresa_id?: string | null
          filial_id?: string | null
          fornecedor_id?: string | null
          id?: string
          modo?: string
          motivo?: string | null
          nfe_id?: string | null
          numero?: number
          tenant_id?: string
          usuario_id?: string | null
          valor_abatido?: number
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "compra_devolucoes_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_devolucoes_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_devolucoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_devolucoes_nfe_id_fkey"
            columns: ["nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_devolucoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_itens: {
        Row: {
          cfop: string | null
          compra_id: string
          created_at: string
          custo_unitario: number
          id: string
          impostos: Json | null
          observacao: string | null
          produto_id: string
          quantidade: number
          quantidade_recebida: number
          tenant_id: string
          total: number
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          cfop?: string | null
          compra_id: string
          created_at?: string
          custo_unitario?: number
          id?: string
          impostos?: Json | null
          observacao?: string | null
          produto_id: string
          quantidade: number
          quantidade_recebida?: number
          tenant_id: string
          total?: number
          unidade?: string | null
        }
        Update: {
          cfop?: string | null
          compra_id?: string
          created_at?: string
          custo_unitario?: number
          id?: string
          impostos?: Json | null
          observacao?: string | null
          produto_id?: string
          quantidade?: number
          quantidade_recebida?: number
          tenant_id?: string
          total?: number
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compra_itens_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_recebimento_itens: {
        Row: {
          compra_item_id: string
          created_at: string
          custo_unitario: number
          divergencia: Database["public"]["Enums"]["divergencia_tipo"] | null
          divergencia_obs: string | null
          id: string
          produto_id: string
          quantidade: number
          recebimento_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          compra_item_id: string
          created_at?: string
          custo_unitario?: number
          divergencia?: Database["public"]["Enums"]["divergencia_tipo"] | null
          divergencia_obs?: string | null
          id?: string
          produto_id: string
          quantidade: number
          recebimento_id: string
          tenant_id: string
        }
        Update: {
          compra_item_id?: string
          created_at?: string
          custo_unitario?: number
          divergencia?: Database["public"]["Enums"]["divergencia_tipo"] | null
          divergencia_obs?: string | null
          id?: string
          produto_id?: string
          quantidade?: number
          recebimento_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "compra_recebimento_itens_compra_item_id_fkey"
            columns: ["compra_item_id"]
            isOneToOne: false
            referencedRelation: "compra_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_recebimento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_recebimento_itens_recebimento_id_fkey"
            columns: ["recebimento_id"]
            isOneToOne: false
            referencedRelation: "compra_recebimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_recebimento_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_recebimentos: {
        Row: {
          compra_id: string
          created_at: string
          data_recebimento: string
          documento: string | null
          id: string
          numero: number | null
          observacao: string | null
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          compra_id: string
          created_at?: string
          data_recebimento?: string
          documento?: string | null
          id?: string
          numero?: number | null
          observacao?: string | null
          tenant_id: string
          usuario_id?: string | null
        }
        Update: {
          compra_id?: string
          created_at?: string
          data_recebimento?: string
          documento?: string | null
          id?: string
          numero?: number | null
          observacao?: string | null
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compra_recebimentos_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_recebimentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_xml: {
        Row: {
          anexado_em: string
          anexado_por: string | null
          compra_id: string
          tenant_id: string
          xml: string
        }
        ComputedFields: never
        Insert: {
          anexado_em?: string
          anexado_por?: string | null
          compra_id: string
          tenant_id: string
          xml: string
        }
        Update: {
          anexado_em?: string
          anexado_por?: string | null
          compra_id?: string
          tenant_id?: string
          xml?: string
        }
        Relationships: [
          {
            foreignKeyName: "compra_xml_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: true
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_xml_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compras: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          condicao_pagamento: string | null
          created_at: string
          deposito_id: string
          desconto: number
          empresa_id: string | null
          filial_id: string | null
          fornecedor_id: string | null
          frete: number
          id: string
          motivo_cancelamento: string | null
          nfe_chave: string | null
          nfe_emissao: string | null
          nfe_impostos: Json | null
          nfe_numero: string | null
          nfe_serie: string | null
          numero: number | null
          observacoes: string | null
          origem: string
          pedido_origem_id: string | null
          previsao_entrega: string | null
          situacao: Database["public"]["Enums"]["compra_situacao"]
          solicitante_id: string | null
          subtotal: number
          tenant_id: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          condicao_pagamento?: string | null
          created_at?: string
          deposito_id: string
          desconto?: number
          empresa_id?: string | null
          filial_id?: string | null
          fornecedor_id?: string | null
          frete?: number
          id?: string
          motivo_cancelamento?: string | null
          nfe_chave?: string | null
          nfe_emissao?: string | null
          nfe_impostos?: Json | null
          nfe_numero?: string | null
          nfe_serie?: string | null
          numero?: number | null
          observacoes?: string | null
          origem?: string
          pedido_origem_id?: string | null
          previsao_entrega?: string | null
          situacao?: Database["public"]["Enums"]["compra_situacao"]
          solicitante_id?: string | null
          subtotal?: number
          tenant_id: string
          total?: number
          updated_at?: string
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          condicao_pagamento?: string | null
          created_at?: string
          deposito_id?: string
          desconto?: number
          empresa_id?: string | null
          filial_id?: string | null
          fornecedor_id?: string | null
          frete?: number
          id?: string
          motivo_cancelamento?: string | null
          nfe_chave?: string | null
          nfe_emissao?: string | null
          nfe_impostos?: Json | null
          nfe_numero?: string | null
          nfe_serie?: string | null
          numero?: number | null
          observacoes?: string | null
          origem?: string
          pedido_origem_id?: string | null
          previsao_entrega?: string | null
          situacao?: Database["public"]["Enums"]["compra_situacao"]
          solicitante_id?: string | null
          subtotal?: number
          tenant_id?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compras_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_pedido_origem_id_fkey"
            columns: ["pedido_origem_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contador_acessos: {
        Row: {
          concedido_em: string
          concedido_por: string
          empresa_id: string
          id: string
          pode_editar_tributos: boolean
          revogado_em: string | null
          revogado_por: string | null
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          concedido_em?: string
          concedido_por: string
          empresa_id: string
          id?: string
          pode_editar_tributos?: boolean
          revogado_em?: string | null
          revogado_por?: string | null
          tenant_id: string
          user_id: string
        }
        Update: {
          concedido_em?: string
          concedido_por?: string
          empresa_id?: string
          id?: string
          pode_editar_tributos?: boolean
          revogado_em?: string | null
          revogado_por?: string | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contador_acessos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contador_acessos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_bancarias: {
        Row: {
          agencia: string | null
          agencia_digito: string | null
          apelido: string
          ativa: boolean
          banco_codigo: string | null
          banco_nome: string | null
          chave_pix: string | null
          cnab_aceite: string
          cnab_carteira: string
          cnab_convenio: string | null
          cnab_dias_baixa: number
          cnab_dias_protesto: number
          cnab_especie: string
          cnab_juros_mes: number
          cnab_layout: string
          cnab_proximo_nsa: number
          cnab400_carteira: string | null
          cnab400_codigo_empresa: string | null
          cnab400_especie: string | null
          conta: string | null
          conta_digito: string | null
          created_at: string
          filial_id: string | null
          id: string
          observacoes: string | null
          padrao: boolean
          saldo_inicial: number
          saldo_inicial_data: string
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          agencia_digito?: string | null
          apelido: string
          ativa?: boolean
          banco_codigo?: string | null
          banco_nome?: string | null
          chave_pix?: string | null
          cnab_aceite?: string
          cnab_carteira?: string
          cnab_convenio?: string | null
          cnab_dias_baixa?: number
          cnab_dias_protesto?: number
          cnab_especie?: string
          cnab_juros_mes?: number
          cnab_layout?: string
          cnab_proximo_nsa?: number
          cnab400_carteira?: string | null
          cnab400_codigo_empresa?: string | null
          cnab400_especie?: string | null
          conta?: string | null
          conta_digito?: string | null
          created_at?: string
          filial_id?: string | null
          id?: string
          observacoes?: string | null
          padrao?: boolean
          saldo_inicial?: number
          saldo_inicial_data?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          agencia?: string | null
          agencia_digito?: string | null
          apelido?: string
          ativa?: boolean
          banco_codigo?: string | null
          banco_nome?: string | null
          chave_pix?: string | null
          cnab_aceite?: string
          cnab_carteira?: string
          cnab_convenio?: string | null
          cnab_dias_baixa?: number
          cnab_dias_protesto?: number
          cnab_especie?: string
          cnab_juros_mes?: number
          cnab_layout?: string
          cnab_proximo_nsa?: number
          cnab400_carteira?: string | null
          cnab400_codigo_empresa?: string | null
          cnab400_especie?: string | null
          conta?: string | null
          conta_digito?: string | null
          created_at?: string
          filial_id?: string | null
          id?: string
          observacoes?: string | null
          padrao?: boolean
          saldo_inicial?: number
          saldo_inicial_data?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_bancarias_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_pagar: {
        Row: {
          categoria: string | null
          categoria_id: string | null
          compra_id: string | null
          created_at: string
          descricao: string
          empresa_id: string | null
          filial_id: string | null
          forma_pagamento: Database["public"]["Enums"]["forma_pagamento"] | null
          fornecedor_id: string | null
          id: string
          motivo_cancelamento: string | null
          numero: number | null
          observacoes: string | null
          parcela: number
          parcelas: number
          recorrencia_id: string | null
          recorrencia_parcela: number | null
          situacao: Database["public"]["Enums"]["conta_situacao"]
          tenant_id: string
          updated_at: string
          valor: number
          valor_pago: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          categoria_id?: string | null
          compra_id?: string | null
          created_at?: string
          descricao: string
          empresa_id?: string | null
          filial_id?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["forma_pagamento"]
            | null
          fornecedor_id?: string | null
          id?: string
          motivo_cancelamento?: string | null
          numero?: number | null
          observacoes?: string | null
          parcela?: number
          parcelas?: number
          recorrencia_id?: string | null
          recorrencia_parcela?: number | null
          situacao?: Database["public"]["Enums"]["conta_situacao"]
          tenant_id: string
          updated_at?: string
          valor: number
          valor_pago?: number
          vencimento: string
        }
        Update: {
          categoria?: string | null
          categoria_id?: string | null
          compra_id?: string | null
          created_at?: string
          descricao?: string
          empresa_id?: string | null
          filial_id?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["forma_pagamento"]
            | null
          fornecedor_id?: string | null
          id?: string
          motivo_cancelamento?: string | null
          numero?: number | null
          observacoes?: string | null
          parcela?: number
          parcelas?: number
          recorrencia_id?: string | null
          recorrencia_parcela?: number | null
          situacao?: Database["public"]["Enums"]["conta_situacao"]
          tenant_id?: string
          updated_at?: string
          valor?: number
          valor_pago?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_recorrencia_id_fkey"
            columns: ["recorrencia_id"]
            isOneToOne: false
            referencedRelation: "financeiro_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_receber: {
        Row: {
          categoria_id: string | null
          cliente_id: string | null
          created_at: string
          descricao: string
          empresa_id: string | null
          filial_id: string | null
          forma_pagamento: Database["public"]["Enums"]["forma_pagamento"] | null
          id: string
          motivo_cancelamento: string | null
          numero: number | null
          observacoes: string | null
          parcela: number
          parcelas: number
          pedido_id: string | null
          recorrencia_id: string | null
          recorrencia_parcela: number | null
          sinal: boolean
          sinal_chave: string | null
          situacao: Database["public"]["Enums"]["conta_situacao"]
          tenant_id: string
          updated_at: string
          valor: number
          valor_recebido: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          categoria_id?: string | null
          cliente_id?: string | null
          created_at?: string
          descricao: string
          empresa_id?: string | null
          filial_id?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["forma_pagamento"]
            | null
          id?: string
          motivo_cancelamento?: string | null
          numero?: number | null
          observacoes?: string | null
          parcela?: number
          parcelas?: number
          pedido_id?: string | null
          recorrencia_id?: string | null
          recorrencia_parcela?: number | null
          sinal?: boolean
          sinal_chave?: string | null
          situacao?: Database["public"]["Enums"]["conta_situacao"]
          tenant_id: string
          updated_at?: string
          valor: number
          valor_recebido?: number
          vencimento: string
        }
        Update: {
          categoria_id?: string | null
          cliente_id?: string | null
          created_at?: string
          descricao?: string
          empresa_id?: string | null
          filial_id?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["forma_pagamento"]
            | null
          id?: string
          motivo_cancelamento?: string | null
          numero?: number | null
          observacoes?: string | null
          parcela?: number
          parcelas?: number
          pedido_id?: string | null
          recorrencia_id?: string | null
          recorrencia_parcela?: number | null
          sinal?: boolean
          sinal_chave?: string | null
          situacao?: Database["public"]["Enums"]["conta_situacao"]
          tenant_id?: string
          updated_at?: string
          valor?: number
          valor_recebido?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_receber_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_recorrencia_id_fkey"
            columns: ["recorrencia_id"]
            isOneToOne: false
            referencedRelation: "financeiro_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contatos: {
        Row: {
          created_at: string
          email: string | null
          id: string
          mensagem: string | null
          nome: string
          origem: string | null
          plano_interesse: string | null
          situacao: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          mensagem?: string | null
          nome: string
          origem?: string | null
          plano_interesse?: string | null
          situacao?: string
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          mensagem?: string | null
          nome?: string
          origem?: string | null
          plano_interesse?: string | null
          situacao?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      credito_autorizacoes: {
        Row: {
          autorizado_em: string | null
          autorizado_por: string | null
          cliente_id: string
          created_at: string
          id: string
          limite: number
          motivo: string | null
          observacao: string | null
          orcamento_id: string | null
          pedido_id: string | null
          saldo_utilizado: number
          situacao: Database["public"]["Enums"]["autorizacao_situacao"]
          solicitante_id: string | null
          tenant_id: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          autorizado_em?: string | null
          autorizado_por?: string | null
          cliente_id: string
          created_at?: string
          id?: string
          limite?: number
          motivo?: string | null
          observacao?: string | null
          orcamento_id?: string | null
          pedido_id?: string | null
          saldo_utilizado?: number
          situacao?: Database["public"]["Enums"]["autorizacao_situacao"]
          solicitante_id?: string | null
          tenant_id: string
          updated_at?: string
          valor: number
        }
        Update: {
          autorizado_em?: string | null
          autorizado_por?: string | null
          cliente_id?: string
          created_at?: string
          id?: string
          limite?: number
          motivo?: string | null
          observacao?: string | null
          orcamento_id?: string | null
          pedido_id?: string | null
          saldo_utilizado?: number
          situacao?: Database["public"]["Enums"]["autorizacao_situacao"]
          solicitante_id?: string | null
          tenant_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "credito_autorizacoes_autorizado_por_fkey"
            columns: ["autorizado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_autorizacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_autorizacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_autorizacoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_autorizacoes_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_autorizacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_personalizado: {
        Row: {
          config: NonNullable<Json>
          painel: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          painel: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          painel?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dashboard_personalizado_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      depositos: {
        Row: {
          ativo: boolean
          created_at: string
          endereco: string | null
          filial_id: string | null
          id: string
          nome: string
          permite_negativo: boolean
          tenant_id: string
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          endereco?: string | null
          filial_id?: string | null
          id?: string
          nome: string
          permite_negativo?: boolean
          tenant_id: string
          tipo?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string
          endereco?: string | null
          filial_id?: string | null
          id?: string
          nome?: string
          permite_negativo?: boolean
          tenant_id?: string
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "depositos_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "depositos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      devolucao_itens: {
        Row: {
          created_at: string
          custo_unitario: number
          devolucao_id: string
          id: string
          pedido_item_id: string | null
          preco_unitario: number
          produto_id: string
          quantidade: number
          tenant_id: string
          total: number
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_unitario?: number
          devolucao_id: string
          id?: string
          pedido_item_id?: string | null
          preco_unitario?: number
          produto_id: string
          quantidade: number
          tenant_id?: string
          total?: number
          unidade?: string | null
        }
        Update: {
          created_at?: string
          custo_unitario?: number
          devolucao_id?: string
          id?: string
          pedido_item_id?: string | null
          preco_unitario?: number
          produto_id?: string
          quantidade?: number
          tenant_id?: string
          total?: number
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "devolucao_itens_devolucao_id_fkey"
            columns: ["devolucao_id"]
            isOneToOne: false
            referencedRelation: "devolucoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucao_itens_pedido_item_id_fkey"
            columns: ["pedido_item_id"]
            isOneToOne: false
            referencedRelation: "pedido_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucao_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      devolucoes: {
        Row: {
          cliente_id: string | null
          created_at: string
          deposito_id: string | null
          empresa_id: string | null
          filial_id: string | null
          id: string
          modo: string
          motivo: string | null
          nfe_id: string | null
          numero: number
          pedido_id: string
          tenant_id: string
          usuario_id: string | null
          valor_abatido: number
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          deposito_id?: string | null
          empresa_id?: string | null
          filial_id?: string | null
          id?: string
          modo?: string
          motivo?: string | null
          nfe_id?: string | null
          numero?: number
          pedido_id: string
          tenant_id?: string
          usuario_id?: string | null
          valor_abatido?: number
          valor_total?: number
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          deposito_id?: string | null
          empresa_id?: string | null
          filial_id?: string | null
          id?: string
          modo?: string
          motivo?: string | null
          nfe_id?: string | null
          numero?: number
          pedido_id?: string
          tenant_id?: string
          usuario_id?: string | null
          valor_abatido?: number
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "devolucoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_nfe_id_fkey"
            columns: ["nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_links: {
        Row: {
          ativo: boolean
          created_at: string
          criado_por: string | null
          id: string
          rotulo: string | null
          slug: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          id?: string
          rotulo?: string | null
          slug: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          id?: string
          rotulo?: string | null
          slug?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_modulos_liberados: {
        Row: {
          empresa_id: string
          modulo: string
        }
        ComputedFields: never
        Insert: {
          empresa_id: string
          modulo: string
        }
        Update: {
          empresa_id?: string
          modulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_modulos_liberados_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas: {
        Row: {
          ativo: boolean
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnae: string | null
          cnae_secundarios: string | null
          cnpj: string | null
          codigo_municipio: string | null
          complemento: string | null
          cor_primaria: string
          created_at: string
          email: string | null
          endereco: string | null
          estado: string | null
          faz_personalizacao: boolean
          id: string
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          logo_path: string | null
          modulos_sem_cnpj: string[]
          nome_fantasia: string | null
          numero: string | null
          pdv_desconto_limite: number
          posicao_menu: string
          ramo_atividade: string
          razao_social: string
          regime_tributario: string
          show_ao_vivo: boolean
          slug: string | null
          telefone: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnae?: string | null
          cnae_secundarios?: string | null
          cnpj?: string | null
          codigo_municipio?: string | null
          complemento?: string | null
          cor_primaria?: string
          created_at?: string
          email?: string | null
          endereco?: string | null
          estado?: string | null
          faz_personalizacao?: boolean
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          logo_path?: string | null
          modulos_sem_cnpj?: string[]
          nome_fantasia?: string | null
          numero?: string | null
          pdv_desconto_limite?: number
          posicao_menu?: string
          ramo_atividade?: string
          razao_social: string
          regime_tributario?: string
          show_ao_vivo?: boolean
          slug?: string | null
          telefone?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnae?: string | null
          cnae_secundarios?: string | null
          cnpj?: string | null
          codigo_municipio?: string | null
          complemento?: string | null
          cor_primaria?: string
          created_at?: string
          email?: string | null
          endereco?: string | null
          estado?: string | null
          faz_personalizacao?: boolean
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          logo_path?: string | null
          modulos_sem_cnpj?: string[]
          nome_fantasia?: string | null
          numero?: string | null
          pdv_desconto_limite?: number
          posicao_menu?: string
          ramo_atividade?: string
          razao_social?: string
          regime_tributario?: string
          show_ao_vivo?: boolean
          slug?: string | null
          telefone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      entrega_itens: {
        Row: {
          created_at: string
          entrega_id: string
          id: string
          pedido_item_id: string
          produto_id: string
          quantidade: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entrega_id: string
          id?: string
          pedido_item_id: string
          produto_id: string
          quantidade: number
          tenant_id: string
        }
        Update: {
          created_at?: string
          entrega_id?: string
          id?: string
          pedido_item_id?: string
          produto_id?: string
          quantidade?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entrega_itens_entrega_id_fkey"
            columns: ["entrega_id"]
            isOneToOne: false
            referencedRelation: "entregas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrega_itens_pedido_item_id_fkey"
            columns: ["pedido_item_id"]
            isOneToOne: false
            referencedRelation: "pedido_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrega_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrega_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      entrega_reagendamentos: {
        Row: {
          created_at: string
          data_anterior: string | null
          data_nova: string | null
          entrega_id: string
          id: string
          motivo: string
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_anterior?: string | null
          data_nova?: string | null
          entrega_id: string
          id?: string
          motivo: string
          tenant_id: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          data_anterior?: string | null
          data_nova?: string | null
          entrega_id?: string
          id?: string
          motivo?: string
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entrega_reagendamentos_entrega_id_fkey"
            columns: ["entrega_id"]
            isOneToOne: false
            referencedRelation: "entregas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrega_reagendamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      entrega_tentativas: {
        Row: {
          created_at: string
          entrega_id: string
          id: string
          motivo: string | null
          observacao: string | null
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entrega_id: string
          id?: string
          motivo?: string | null
          observacao?: string | null
          tenant_id: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          entrega_id?: string
          id?: string
          motivo?: string | null
          observacao?: string | null
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entrega_tentativas_entrega_id_fkey"
            columns: ["entrega_id"]
            isOneToOne: false
            referencedRelation: "entregas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrega_tentativas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      entregas: {
        Row: {
          assinatura: string | null
          chave_idempotencia: string | null
          created_at: string
          data_entrega: string
          data_saida: string | null
          endereco_entrega: string | null
          foto_url: string | null
          id: string
          latitude: number | null
          longitude: number | null
          motivo_insucesso: string | null
          motorista_id: string | null
          numero: number | null
          observacao: string | null
          pedido_id: string
          previsao_data: string | null
          reagendamentos: number
          recebedor: string | null
          recebedor_documento: string | null
          responsavel: string | null
          sequencia: number | null
          situacao: string
          tenant_id: string
          tipo: string
          usuario_id: string | null
          veiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura?: string | null
          chave_idempotencia?: string | null
          created_at?: string
          data_entrega?: string
          data_saida?: string | null
          endereco_entrega?: string | null
          foto_url?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          motivo_insucesso?: string | null
          motorista_id?: string | null
          numero?: number | null
          observacao?: string | null
          pedido_id: string
          previsao_data?: string | null
          reagendamentos?: number
          recebedor?: string | null
          recebedor_documento?: string | null
          responsavel?: string | null
          sequencia?: number | null
          situacao?: string
          tenant_id: string
          tipo?: string
          usuario_id?: string | null
          veiculo_id?: string | null
        }
        Update: {
          assinatura?: string | null
          chave_idempotencia?: string | null
          created_at?: string
          data_entrega?: string
          data_saida?: string | null
          endereco_entrega?: string | null
          foto_url?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          motivo_insucesso?: string | null
          motorista_id?: string | null
          numero?: number | null
          observacao?: string | null
          pedido_id?: string
          previsao_data?: string | null
          reagendamentos?: number
          recebedor?: string | null
          recebedor_documento?: string | null
          responsavel?: string | null
          sequencia?: number | null
          situacao?: string
          tenant_id?: string
          tipo?: string
          usuario_id?: string | null
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entregas_motorista_id_fkey"
            columns: ["motorista_id"]
            isOneToOne: false
            referencedRelation: "motoristas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      erros_app: {
        Row: {
          id: string
          impressao: string
          mensagem: string
          navegador: string | null
          ocorrencias: number
          origem: string
          primeira_vez: string
          rota: string | null
          situacao: string
          situacao_em: string | null
          stack: string | null
          tenant_id: string | null
          ultima_vez: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          impressao: string
          mensagem: string
          navegador?: string | null
          ocorrencias?: number
          origem: string
          primeira_vez?: string
          rota?: string | null
          situacao?: string
          situacao_em?: string | null
          stack?: string | null
          tenant_id?: string | null
          ultima_vez?: string
        }
        Update: {
          id?: string
          impressao?: string
          mensagem?: string
          navegador?: string | null
          ocorrencias?: number
          origem?: string
          primeira_vez?: string
          rota?: string | null
          situacao?: string
          situacao_em?: string | null
          stack?: string | null
          tenant_id?: string | null
          ultima_vez?: string
        }
        Relationships: [
          {
            foreignKeyName: "erros_app_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_grade: {
        Row: {
          deposito_id: string
          id: string
          produto_id: string
          quantidade: number
          tamanho: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          deposito_id: string
          id?: string
          produto_id: string
          quantidade?: number
          tamanho: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          deposito_id?: string
          id?: string
          produto_id?: string
          quantidade?: number
          tamanho?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estoque_grade_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_grade_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_grade_movimentos: {
        Row: {
          created_at: string
          deposito_id: string
          documento: string | null
          id: string
          origem: string
          produto_id: string
          quantidade: number
          saldo_apos: number
          tamanho: string
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deposito_id: string
          documento?: string | null
          id?: string
          origem?: string
          produto_id: string
          quantidade: number
          saldo_apos: number
          tamanho: string
          tenant_id: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          deposito_id?: string
          documento?: string | null
          id?: string
          origem?: string
          produto_id?: string
          quantidade?: number
          saldo_apos?: number
          tamanho?: string
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_grade_movimentos_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_grade_movimentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_lote_movimentos: {
        Row: {
          created_at: string
          documento: string | null
          id: string
          lote_id: string
          motivo: string | null
          quantidade: number
          saldo_posterior: number
          tenant_id: string
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          documento?: string | null
          id?: string
          lote_id: string
          motivo?: string | null
          quantidade: number
          saldo_posterior: number
          tenant_id: string
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          documento?: string | null
          id?: string
          lote_id?: string
          motivo?: string | null
          quantidade?: number
          saldo_posterior?: number
          tenant_id?: string
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_lote_movimentos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "estoque_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_lote_movimentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_lotes: {
        Row: {
          calibre: string
          created_at: string
          deposito_id: string
          id: string
          lote: string
          produto_id: string
          quantidade: number
          tenant_id: string
          tonalidade: string
          updated_at: string
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          calibre?: string
          created_at?: string
          deposito_id: string
          id?: string
          lote: string
          produto_id: string
          quantidade?: number
          tenant_id: string
          tonalidade?: string
          updated_at?: string
          validade?: string | null
        }
        Update: {
          calibre?: string
          created_at?: string
          deposito_id?: string
          id?: string
          lote?: string
          produto_id?: string
          quantidade?: number
          tenant_id?: string
          tonalidade?: string
          updated_at?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_lotes_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_lotes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_lotes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_movimentacoes: {
        Row: {
          created_at: string
          custo_unitario: number
          deposito_destino_id: string | null
          deposito_id: string
          documento: string | null
          id: string
          motivo: string | null
          produto_id: string
          quantidade: number
          saldo_anterior: number | null
          saldo_posterior: number | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["mov_tipo"]
          unidade: string | null
          usuario_id: string | null
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_unitario?: number
          deposito_destino_id?: string | null
          deposito_id: string
          documento?: string | null
          id?: string
          motivo?: string | null
          produto_id: string
          quantidade: number
          saldo_anterior?: number | null
          saldo_posterior?: number | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["mov_tipo"]
          unidade?: string | null
          usuario_id?: string | null
          valor_total?: number
        }
        Update: {
          created_at?: string
          custo_unitario?: number
          deposito_destino_id?: string | null
          deposito_id?: string
          documento?: string | null
          id?: string
          motivo?: string | null
          produto_id?: string
          quantidade?: number
          saldo_anterior?: number | null
          saldo_posterior?: number | null
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["mov_tipo"]
          unidade?: string | null
          usuario_id?: string | null
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "estoque_movimentacoes_deposito_destino_id_fkey"
            columns: ["deposito_destino_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_movimentacoes_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_movimentacoes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_movimentacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      estoques: {
        Row: {
          custo_medio: number
          deposito_id: string
          id: string
          localizacao: string | null
          produto_id: string
          quantidade: number
          reservado: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          custo_medio?: number
          deposito_id: string
          id?: string
          localizacao?: string | null
          produto_id: string
          quantidade?: number
          reservado?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          custo_medio?: number
          deposito_id?: string
          id?: string
          localizacao?: string | null
          produto_id?: string
          quantidade?: number
          reservado?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estoques_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoques_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoques_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      faixas_desconto: {
        Row: {
          ativa: boolean
          categoria_id: string | null
          created_at: string
          id: string
          marca: string | null
          percentual: number
          perfil: Database["public"]["Enums"]["app_role"] | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          categoria_id?: string | null
          created_at?: string
          id?: string
          marca?: string | null
          percentual: number
          perfil?: Database["public"]["Enums"]["app_role"] | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          categoria_id?: string | null
          created_at?: string
          id?: string
          marca?: string | null
          percentual?: number
          perfil?: Database["public"]["Enums"]["app_role"] | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "faixas_desconto_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faixas_desconto_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      filiais: {
        Row: {
          ativo: boolean
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnpj: string | null
          codigo: string | null
          created_at: string
          empresa_id: string
          endereco: string | null
          estado: string | null
          id: string
          inscricao_estadual: string | null
          nome: string
          numero: string | null
          situacao: string
          telefone: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          codigo?: string | null
          created_at?: string
          empresa_id: string
          endereco?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          nome: string
          numero?: string | null
          situacao?: string
          telefone?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          codigo?: string | null
          created_at?: string
          empresa_id?: string
          endereco?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          nome?: string
          numero?: string | null
          situacao?: string
          telefone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "filiais_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "filiais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_baixas: {
        Row: {
          caixa_id: string | null
          chave_operacao: string | null
          conta_bancaria_id: string | null
          conta_pagar_id: string | null
          conta_receber_id: string | null
          created_at: string
          data_baixa: string
          desconto: number
          estorno_de: string | null
          forma_pagamento: Database["public"]["Enums"]["forma_pagamento"]
          id: string
          juros: number
          motivo_estorno: string | null
          multa: number
          observacao: string | null
          tenant_id: string
          usuario_id: string | null
          valor: number
          valor_liquido: number | null
        }
        ComputedFields: never
        Insert: {
          caixa_id?: string | null
          chave_operacao?: string | null
          conta_bancaria_id?: string | null
          conta_pagar_id?: string | null
          conta_receber_id?: string | null
          created_at?: string
          data_baixa?: string
          desconto?: number
          estorno_de?: string | null
          forma_pagamento: Database["public"]["Enums"]["forma_pagamento"]
          id?: string
          juros?: number
          motivo_estorno?: string | null
          multa?: number
          observacao?: string | null
          tenant_id: string
          usuario_id?: string | null
          valor: number
          valor_liquido?: number | null
        }
        Update: {
          caixa_id?: string | null
          chave_operacao?: string | null
          conta_bancaria_id?: string | null
          conta_pagar_id?: string | null
          conta_receber_id?: string | null
          created_at?: string
          data_baixa?: string
          desconto?: number
          estorno_de?: string | null
          forma_pagamento?: Database["public"]["Enums"]["forma_pagamento"]
          id?: string
          juros?: number
          motivo_estorno?: string | null
          multa?: number
          observacao?: string | null
          tenant_id?: string
          usuario_id?: string | null
          valor?: number
          valor_liquido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_baixas_caixa_id_fkey"
            columns: ["caixa_id"]
            isOneToOne: false
            referencedRelation: "caixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_estorno_de_fkey"
            columns: ["estorno_de"]
            isOneToOne: false
            referencedRelation: "financeiro_baixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_categorias: {
        Row: {
          ativa: boolean
          created_at: string
          grupo: string
          id: string
          nome: string
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          created_at?: string
          grupo: string
          id?: string
          nome: string
          tenant_id?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          created_at?: string
          grupo?: string
          id?: string
          nome?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_categorias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lotes: {
        Row: {
          baixas: string[]
          created_at: string
          id: string
          pedido: NonNullable<Json>
          tenant_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          baixas?: string[]
          created_at?: string
          id: string
          pedido: NonNullable<Json>
          tenant_id: string
          usuario_id: string
        }
        Update: {
          baixas?: string[]
          created_at?: string
          id?: string
          pedido?: NonNullable<Json>
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: []
      }
      financeiro_recorrencias: {
        Row: {
          ativa: boolean
          categoria_id: string | null
          created_at: string
          criado_por: string
          descricao: string
          empresa_id: string | null
          erro_geracao: string | null
          filial_id: string | null
          fim: string | null
          forma: Database["public"]["Enums"]["forma_pagamento"]
          id: string
          pessoa_id: string | null
          primeiro_vencimento: string
          proxima_parcela: number
          tenant_id: string
          tipo: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          categoria_id?: string | null
          created_at?: string
          criado_por: string
          descricao: string
          empresa_id?: string | null
          erro_geracao?: string | null
          filial_id?: string | null
          fim?: string | null
          forma: Database["public"]["Enums"]["forma_pagamento"]
          id?: string
          pessoa_id?: string | null
          primeiro_vencimento: string
          proxima_parcela?: number
          tenant_id: string
          tipo: string
          updated_at?: string
          valor: number
        }
        Update: {
          ativa?: boolean
          categoria_id?: string | null
          created_at?: string
          criado_por?: string
          descricao?: string
          empresa_id?: string | null
          erro_geracao?: string | null
          filial_id?: string | null
          fim?: string | null
          forma?: Database["public"]["Enums"]["forma_pagamento"]
          id?: string
          pessoa_id?: string | null
          primeiro_vencimento?: string
          proxima_parcela?: number
          tenant_id?: string
          tipo?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_recorrencias_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_certificados: {
        Row: {
          atualizado_em: string
          chave_versao: number
          cnpj: string
          criado_em: string
          criado_por: string | null
          fiscal_config_id: string
          id: string
          pfx_cifrado: string
          senha_cifrada: string
          tenant_id: string
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          chave_versao: number
          cnpj: string
          criado_em?: string
          criado_por?: string | null
          fiscal_config_id: string
          id?: string
          pfx_cifrado: string
          senha_cifrada: string
          tenant_id: string
          validade?: string | null
        }
        Update: {
          atualizado_em?: string
          chave_versao?: number
          cnpj?: string
          criado_em?: string
          criado_por?: string | null
          fiscal_config_id?: string
          id?: string
          pfx_cifrado?: string
          senha_cifrada?: string
          tenant_id?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_certificados_fiscal_config_id_fkey"
            columns: ["fiscal_config_id"]
            isOneToOne: true
            referencedRelation: "fiscal_config"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_certificados_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_config: {
        Row: {
          aliquota_cofins: number
          aliquota_icms_interestadual: number
          aliquota_icms_interna: number
          aliquota_iss: number
          aliquota_pis: number
          ambiente: string
          certificado_nome: string | null
          certificado_observacoes: string | null
          certificado_tipo: string | null
          certificado_titular: string | null
          certificado_validade: string | null
          cfop_padrao: string
          codigo_servico: string | null
          conta_emissor: string | null
          created_at: string
          cst_cofins: string
          cst_pis: string
          distribuicao: string | null
          emissor: string | null
          empresa_id: string | null
          filial_id: string | null
          id: string
          informacoes_complementares: string | null
          item_lista_servico: string | null
          mva_st: number
          nfse_codigo_municipio: string | null
          nfse_codigo_tributacao: string | null
          nfse_incentivador_cultural: boolean | null
          nfse_iss_retido: boolean | null
          nfse_observacoes: string | null
          nfse_optante_simples: boolean | null
          nfse_padrao: string | null
          nfse_prefeitura: string | null
          nfse_regime_especial: string | null
          nfse_token: string | null
          nfse_url: string | null
          nfse_usuario: string | null
          proximo_numero: number
          proximo_numero_nfse: number | null
          reducao_base_icms: number
          regime_tributario: string
          responsavel_tecnico_cnpj: string | null
          responsavel_tecnico_contato: string | null
          responsavel_tecnico_email: string | null
          responsavel_tecnico_fone: string | null
          serie: number
          serie_nfse: number | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliquota_cofins?: number
          aliquota_icms_interestadual?: number
          aliquota_icms_interna?: number
          aliquota_iss?: number
          aliquota_pis?: number
          ambiente?: string
          certificado_nome?: string | null
          certificado_observacoes?: string | null
          certificado_tipo?: string | null
          certificado_titular?: string | null
          certificado_validade?: string | null
          cfop_padrao?: string
          codigo_servico?: string | null
          conta_emissor?: string | null
          created_at?: string
          cst_cofins?: string
          cst_pis?: string
          distribuicao?: string | null
          emissor?: string | null
          empresa_id?: string | null
          filial_id?: string | null
          id?: string
          informacoes_complementares?: string | null
          item_lista_servico?: string | null
          mva_st?: number
          nfse_codigo_municipio?: string | null
          nfse_codigo_tributacao?: string | null
          nfse_incentivador_cultural?: boolean | null
          nfse_iss_retido?: boolean | null
          nfse_observacoes?: string | null
          nfse_optante_simples?: boolean | null
          nfse_padrao?: string | null
          nfse_prefeitura?: string | null
          nfse_regime_especial?: string | null
          nfse_token?: string | null
          nfse_url?: string | null
          nfse_usuario?: string | null
          proximo_numero?: number
          proximo_numero_nfse?: number | null
          reducao_base_icms?: number
          regime_tributario?: string
          responsavel_tecnico_cnpj?: string | null
          responsavel_tecnico_contato?: string | null
          responsavel_tecnico_email?: string | null
          responsavel_tecnico_fone?: string | null
          serie?: number
          serie_nfse?: number | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          aliquota_cofins?: number
          aliquota_icms_interestadual?: number
          aliquota_icms_interna?: number
          aliquota_iss?: number
          aliquota_pis?: number
          ambiente?: string
          certificado_nome?: string | null
          certificado_observacoes?: string | null
          certificado_tipo?: string | null
          certificado_titular?: string | null
          certificado_validade?: string | null
          cfop_padrao?: string
          codigo_servico?: string | null
          conta_emissor?: string | null
          created_at?: string
          cst_cofins?: string
          cst_pis?: string
          distribuicao?: string | null
          emissor?: string | null
          empresa_id?: string | null
          filial_id?: string | null
          id?: string
          informacoes_complementares?: string | null
          item_lista_servico?: string | null
          mva_st?: number
          nfse_codigo_municipio?: string | null
          nfse_codigo_tributacao?: string | null
          nfse_incentivador_cultural?: boolean | null
          nfse_iss_retido?: boolean | null
          nfse_observacoes?: string | null
          nfse_optante_simples?: boolean | null
          nfse_padrao?: string | null
          nfse_prefeitura?: string | null
          nfse_regime_especial?: string | null
          nfse_token?: string | null
          nfse_url?: string | null
          nfse_usuario?: string | null
          proximo_numero?: number
          proximo_numero_nfse?: number | null
          reducao_base_icms?: number
          regime_tributario?: string
          responsavel_tecnico_cnpj?: string | null
          responsavel_tecnico_contato?: string | null
          responsavel_tecnico_email?: string | null
          responsavel_tecnico_fone?: string | null
          serie?: number
          serie_nfse?: number | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_config_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_config_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_empresa_ocultas: {
        Row: {
          criado_em: string
          criado_por: string | null
          motivo: string
          regra_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          motivo: string
          regra_id: string
          tenant_id: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          motivo?: string
          regra_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_empresa_ocultas_regra_id_fkey"
            columns: ["regra_id"]
            isOneToOne: false
            referencedRelation: "fiscal_regras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_empresa_ocultas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_empresa_regras: {
        Row: {
          ativa: boolean
          cest: string | null
          criado_em: string
          criado_por: string | null
          id: string
          ncm_prefixo: string
          observacao: string | null
          operacao: string | null
          perfil_id: string
          regime: string | null
          tenant_id: string
          uf_destino: string | null
          versao: number
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          cest?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          ncm_prefixo: string
          observacao?: string | null
          operacao?: string | null
          perfil_id: string
          regime?: string | null
          tenant_id: string
          uf_destino?: string | null
          versao?: number
          vigencia_fim?: string | null
          vigencia_inicio: string
        }
        Update: {
          ativa?: boolean
          cest?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          ncm_prefixo?: string
          observacao?: string | null
          operacao?: string | null
          perfil_id?: string
          regime?: string | null
          tenant_id?: string
          uf_destino?: string | null
          versao?: number
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_empresa_regras_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "fiscal_perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_empresa_regras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_perfis: {
        Row: {
          aliq_cofins: number | null
          aliq_icms: number | null
          aliq_pis: number | null
          cclasstrib: string | null
          cfop: string | null
          criado_em: string
          csosn: string | null
          cst_cofins: string | null
          cst_ibs_cbs: string | null
          cst_icms: string | null
          cst_pis: string | null
          descricao: string | null
          id: string
          mva_st: number | null
          nome: string
          origem: string | null
          reducao_base_icms: number | null
          tenant_id: string | null
          _fiscal_perfil_json: Json | null
        }
        ComputedFields: "_fiscal_perfil_json"
        Insert: {
          aliq_cofins?: number | null
          aliq_icms?: number | null
          aliq_pis?: number | null
          cclasstrib?: string | null
          cfop?: string | null
          criado_em?: string
          csosn?: string | null
          cst_cofins?: string | null
          cst_ibs_cbs?: string | null
          cst_icms?: string | null
          cst_pis?: string | null
          descricao?: string | null
          id?: string
          mva_st?: number | null
          nome: string
          origem?: string | null
          reducao_base_icms?: number | null
          tenant_id?: string | null
        }
        Update: {
          aliq_cofins?: number | null
          aliq_icms?: number | null
          aliq_pis?: number | null
          cclasstrib?: string | null
          cfop?: string | null
          criado_em?: string
          csosn?: string | null
          cst_cofins?: string | null
          cst_ibs_cbs?: string | null
          cst_icms?: string | null
          cst_pis?: string | null
          descricao?: string | null
          id?: string
          mva_st?: number | null
          nome?: string
          origem?: string | null
          reducao_base_icms?: number | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_perfis_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_regras: {
        Row: {
          ativa: boolean
          cest: string | null
          criado_em: string
          criado_por: string | null
          fonte: string | null
          id: string
          ncm_prefixo: string
          observacao: string | null
          operacao: string | null
          perfil_id: string
          regime: string | null
          uf_destino: string | null
          versao: number
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          cest?: string | null
          criado_em?: string
          criado_por?: string | null
          fonte?: string | null
          id?: string
          ncm_prefixo: string
          observacao?: string | null
          operacao?: string | null
          perfil_id: string
          regime?: string | null
          uf_destino?: string | null
          versao?: number
          vigencia_fim?: string | null
          vigencia_inicio: string
        }
        Update: {
          ativa?: boolean
          cest?: string | null
          criado_em?: string
          criado_por?: string | null
          fonte?: string | null
          id?: string
          ncm_prefixo?: string
          observacao?: string | null
          operacao?: string | null
          perfil_id?: string
          regime?: string | null
          uf_destino?: string | null
          versao?: number
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_regras_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "fiscal_perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedores: {
        Row: {
          ativo: boolean
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnpj: string | null
          condicao_pagamento: string | null
          contato: string | null
          created_at: string
          email: string | null
          endereco: string | null
          estado: string | null
          id: string
          inscricao_estadual: string | null
          nome_fantasia: string | null
          numero: string | null
          prazo_entrega_dias: number | null
          razao_social: string
          telefone: string | null
          tenant_id: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          condicao_pagamento?: string | null
          contato?: string | null
          created_at?: string
          email?: string | null
          endereco?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          prazo_entrega_dias?: number | null
          razao_social: string
          telefone?: string | null
          tenant_id: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          condicao_pagamento?: string | null
          contato?: string | null
          created_at?: string
          email?: string | null
          endereco?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          prazo_entrega_dias?: number | null
          razao_social?: string
          telefone?: string | null
          tenant_id?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fornecedores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      gestor_autorizacoes: {
        Row: {
          acao: string
          created_at: string
          expira_em: string
          gestor_id: string
          id: string
          operador_id: string | null
          tenant_id: string
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          expira_em?: string
          gestor_id: string
          id?: string
          operador_id?: string | null
          tenant_id: string
          usado_em?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          expira_em?: string
          gestor_id?: string
          id?: string
          operador_id?: string | null
          tenant_id?: string
          usado_em?: string | null
        }
        Relationships: []
      }
      granel_aberturas: {
        Row: {
          created_at: string
          custo_kg: number
          custo_saco: number
          deposito_id: string
          granel_produto_id: string
          id: string
          kg: number
          saco_produto_id: string
          sacos: number
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_kg?: number
          custo_saco?: number
          deposito_id: string
          granel_produto_id: string
          id?: string
          kg: number
          saco_produto_id: string
          sacos: number
          tenant_id?: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          custo_kg?: number
          custo_saco?: number
          deposito_id?: string
          granel_produto_id?: string
          id?: string
          kg?: number
          saco_produto_id?: string
          sacos?: number
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "granel_aberturas_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "granel_aberturas_granel_produto_id_fkey"
            columns: ["granel_produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "granel_aberturas_saco_produto_id_fkey"
            columns: ["saco_produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "granel_aberturas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_config: {
        Row: {
          checkin_hora: string
          checkout_hora: string
          cobra_diaria_no_checkout_tardio: boolean
          created_at: string
          exige_documento_checkin: boolean
          filial_id: string
          fuso: string
          id: string
          taxa_turismo_por_hospede_noite: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checkin_hora?: string
          checkout_hora?: string
          cobra_diaria_no_checkout_tardio?: boolean
          created_at?: string
          exige_documento_checkin?: boolean
          filial_id: string
          fuso?: string
          id?: string
          taxa_turismo_por_hospede_noite?: number
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          checkin_hora?: string
          checkout_hora?: string
          cobra_diaria_no_checkout_tardio?: boolean
          created_at?: string
          exige_documento_checkin?: boolean
          filial_id?: string
          fuso?: string
          id?: string
          taxa_turismo_por_hospede_noite?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_config_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_diarias: {
        Row: {
          created_at: string
          data: string
          id: string
          lancada: boolean
          reserva_uh_id: string
          tarifa_id: string | null
          tenant_id: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          id?: string
          lancada?: boolean
          reserva_uh_id: string
          tarifa_id?: string | null
          tenant_id?: string
          updated_at?: string
          valor: number
        }
        Update: {
          created_at?: string
          data?: string
          id?: string
          lancada?: boolean
          reserva_uh_id?: string
          tarifa_id?: string | null
          tenant_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "hs_diarias_reserva_uh_fk"
            columns: ["reserva_uh_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "hs_reserva_uhs"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_diarias_tarifa_id_fkey"
            columns: ["tarifa_id"]
            isOneToOne: false
            referencedRelation: "hs_tarifas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_diarias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_folio_notas: {
        Row: {
          created_at: string
          filial_id: string
          folio_id: string
          id: string
          nfe_id: string
          reserva_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filial_id: string
          folio_id: string
          id?: string
          nfe_id: string
          reserva_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          filial_id?: string
          folio_id?: string
          id?: string
          nfe_id?: string
          reserva_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_folio_notas_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_folio_notas_folio_fk"
            columns: ["folio_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_folios"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_folio_notas_nfe_id_fkey"
            columns: ["nfe_id"]
            isOneToOne: true
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_folio_notas_reserva_fk"
            columns: ["reserva_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_reservas"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_folio_notas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_folios: {
        Row: {
          caixa_id: string | null
          created_at: string
          fechado_em: string | null
          filial_id: string
          id: string
          principal: boolean
          reserva_id: string
          situacao: string
          tenant_id: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caixa_id?: string | null
          created_at?: string
          fechado_em?: string | null
          filial_id: string
          id?: string
          principal?: boolean
          reserva_id: string
          situacao?: string
          tenant_id?: string
          titulo?: string
          updated_at?: string
        }
        Update: {
          caixa_id?: string | null
          created_at?: string
          fechado_em?: string | null
          filial_id?: string
          id?: string
          principal?: boolean
          reserva_id?: string
          situacao?: string
          tenant_id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_folios_caixa_id_fkey"
            columns: ["caixa_id"]
            isOneToOne: false
            referencedRelation: "caixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_folios_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_folios_reserva_fk"
            columns: ["reserva_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_reservas"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_folios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_hospedes: {
        Row: {
          ativo: boolean
          cidade_residencia: string | null
          cliente_id: string | null
          created_at: string
          data_nascimento: string | null
          destino: string | null
          documento_numero: string | null
          documento_tipo: string | null
          email: string | null
          estado_residencia: string | null
          id: string
          meio_transporte: string | null
          motivo_viagem: string | null
          nacionalidade: string
          nome: string
          observacoes: string | null
          pais_residencia: string
          procedencia: string | null
          profissao: string | null
          sexo: string | null
          telefone: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cidade_residencia?: string | null
          cliente_id?: string | null
          created_at?: string
          data_nascimento?: string | null
          destino?: string | null
          documento_numero?: string | null
          documento_tipo?: string | null
          email?: string | null
          estado_residencia?: string | null
          id?: string
          meio_transporte?: string | null
          motivo_viagem?: string | null
          nacionalidade?: string
          nome: string
          observacoes?: string | null
          pais_residencia?: string
          procedencia?: string | null
          profissao?: string | null
          sexo?: string | null
          telefone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cidade_residencia?: string | null
          cliente_id?: string | null
          created_at?: string
          data_nascimento?: string | null
          destino?: string | null
          documento_numero?: string | null
          documento_tipo?: string | null
          email?: string | null
          estado_residencia?: string | null
          id?: string
          meio_transporte?: string | null
          motivo_viagem?: string | null
          nacionalidade?: string
          nome?: string
          observacoes?: string | null
          pais_residencia?: string
          procedencia?: string | null
          profissao?: string | null
          sexo?: string | null
          telefone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_hospedes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_hospedes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_lancamentos: {
        Row: {
          created_at: string
          criado_por: string | null
          data_competencia: string
          descricao: string
          estorna_id: string | null
          filial_id: string
          folio_id: string
          id: string
          motivo: string | null
          origem_ref: string | null
          produto_id: string | null
          quantidade: number
          reserva_uh_id: string | null
          tenant_id: string
          tipo: string
          total: number
          updated_at: string
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          data_competencia: string
          descricao: string
          estorna_id?: string | null
          filial_id: string
          folio_id: string
          id?: string
          motivo?: string | null
          origem_ref?: string | null
          produto_id?: string | null
          quantidade: number
          reserva_uh_id?: string | null
          tenant_id?: string
          tipo: string
          total: number
          updated_at?: string
          valor_unitario: number
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data_competencia?: string
          descricao?: string
          estorna_id?: string | null
          filial_id?: string
          folio_id?: string
          id?: string
          motivo?: string | null
          origem_ref?: string | null
          produto_id?: string | null
          quantidade?: number
          reserva_uh_id?: string | null
          tenant_id?: string
          tipo?: string
          total?: number
          updated_at?: string
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "hs_lancamentos_estorna_id_fkey"
            columns: ["estorna_id"]
            isOneToOne: false
            referencedRelation: "hs_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_lancamentos_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_lancamentos_folio_fk"
            columns: ["folio_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_folios"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_lancamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_lancamentos_reserva_uh_fk"
            columns: ["reserva_uh_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_reserva_uhs"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_lancamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_ocupacoes: {
        Row: {
          created_at: string
          created_by: string | null
          filial_id: string
          id: string
          motivo: string | null
          origem: string
          periodo: unknown
          reserva_uh_id: string | null
          tenant_id: string
          uh_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          filial_id: string
          id?: string
          motivo?: string | null
          origem: string
          periodo: unknown
          reserva_uh_id?: string | null
          tenant_id?: string
          uh_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          filial_id?: string
          id?: string
          motivo?: string | null
          origem?: string
          periodo?: unknown
          reserva_uh_id?: string | null
          tenant_id?: string
          uh_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_ocupacoes_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_ocupacoes_reserva_uh_fk"
            columns: ["reserva_uh_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_reserva_uhs"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_ocupacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_ocupacoes_uh_fk"
            columns: ["uh_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_uhs"
            referencedColumns: ["id", "filial_id"]
          },
        ]
      }
      hs_pagamentos: {
        Row: {
          caixa_id: string
          caixa_movimento_id: string | null
          chave_idempotencia: string | null
          created_at: string
          filial_id: string
          folio_id: string
          forma: Database["public"]["Enums"]["forma_pagamento"]
          id: string
          tenant_id: string
          tipo: string
          updated_at: string
          usuario_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          caixa_id: string
          caixa_movimento_id?: string | null
          chave_idempotencia?: string | null
          created_at?: string
          filial_id: string
          folio_id: string
          forma: Database["public"]["Enums"]["forma_pagamento"]
          id?: string
          tenant_id?: string
          tipo: string
          updated_at?: string
          usuario_id?: string | null
          valor: number
        }
        Update: {
          caixa_id?: string
          caixa_movimento_id?: string | null
          chave_idempotencia?: string | null
          created_at?: string
          filial_id?: string
          folio_id?: string
          forma?: Database["public"]["Enums"]["forma_pagamento"]
          id?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
          usuario_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "hs_pagamentos_caixa_id_fkey"
            columns: ["caixa_id"]
            isOneToOne: false
            referencedRelation: "caixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_pagamentos_caixa_movimento_id_fkey"
            columns: ["caixa_movimento_id"]
            isOneToOne: false
            referencedRelation: "caixa_movimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_pagamentos_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_pagamentos_folio_fk"
            columns: ["folio_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_folios"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_pagamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_reserva_hospedes: {
        Row: {
          created_at: string
          hospede_id: string
          id: string
          principal: boolean
          reserva_uh_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hospede_id: string
          id?: string
          principal?: boolean
          reserva_uh_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          hospede_id?: string
          id?: string
          principal?: boolean
          reserva_uh_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_reserva_hospedes_hospede_fk"
            columns: ["hospede_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "hs_hospedes"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_reserva_hospedes_reserva_uh_fk"
            columns: ["reserva_uh_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "hs_reserva_uhs"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_reserva_hospedes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_reserva_uhs: {
        Row: {
          adultos: number
          checkin_em: string | null
          checkout_em: string | null
          created_at: string
          criancas: number
          entrada: string
          filial_id: string
          id: string
          reserva_id: string
          saida: string
          situacao: string
          tenant_id: string
          tipo_id: string
          uh_id: string | null
          updated_at: string
          valor_acordado_total: number | null
        }
        ComputedFields: never
        Insert: {
          adultos?: number
          checkin_em?: string | null
          checkout_em?: string | null
          created_at?: string
          criancas?: number
          entrada: string
          filial_id: string
          id?: string
          reserva_id: string
          saida: string
          situacao?: string
          tenant_id?: string
          tipo_id: string
          uh_id?: string | null
          updated_at?: string
          valor_acordado_total?: number | null
        }
        Update: {
          adultos?: number
          checkin_em?: string | null
          checkout_em?: string | null
          created_at?: string
          criancas?: number
          entrada?: string
          filial_id?: string
          id?: string
          reserva_id?: string
          saida?: string
          situacao?: string
          tenant_id?: string
          tipo_id?: string
          uh_id?: string | null
          updated_at?: string
          valor_acordado_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hs_reserva_uhs_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_reserva_uhs_reserva_fk"
            columns: ["reserva_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_reservas"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_reserva_uhs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_reserva_uhs_tipo_fk"
            columns: ["tipo_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_tipos_uh"
            referencedColumns: ["id", "filial_id"]
          },
          {
            foreignKeyName: "hs_reserva_uhs_uh_fk"
            columns: ["uh_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_uhs"
            referencedColumns: ["id", "filial_id"]
          },
        ]
      }
      hs_reservas: {
        Row: {
          cancelada_em: string | null
          chave_idempotencia: string | null
          created_at: string
          criada_por: string | null
          filial_id: string
          id: string
          motivo_cancelamento: string | null
          numero: number
          observacoes: string | null
          origem: string
          pagador_cliente_id: string | null
          situacao: string
          tenant_id: string
          titular_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelada_em?: string | null
          chave_idempotencia?: string | null
          created_at?: string
          criada_por?: string | null
          filial_id: string
          id?: string
          motivo_cancelamento?: string | null
          numero: number
          observacoes?: string | null
          origem?: string
          pagador_cliente_id?: string | null
          situacao?: string
          tenant_id?: string
          titular_id: string
          updated_at?: string
        }
        Update: {
          cancelada_em?: string | null
          chave_idempotencia?: string | null
          created_at?: string
          criada_por?: string | null
          filial_id?: string
          id?: string
          motivo_cancelamento?: string | null
          numero?: number
          observacoes?: string | null
          origem?: string
          pagador_cliente_id?: string | null
          situacao?: string
          tenant_id?: string
          titular_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_reservas_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_reservas_pagador_cliente_id_fkey"
            columns: ["pagador_cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_reservas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_reservas_titular_fk"
            columns: ["titular_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "hs_hospedes"
            referencedColumns: ["id", "tenant_id"]
          },
        ]
      }
      hs_tarifas: {
        Row: {
          ativo: boolean
          created_at: string
          dias_semana: number[]
          id: string
          minimo_noites: number
          nome: string
          pessoas_incluidas: number
          prioridade: number
          tenant_id: string
          tipo_id: string
          updated_at: string
          valor_adulto_extra: number
          valor_crianca: number
          valor_diaria: number
          vigencia_ate: string
          vigencia_de: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          dias_semana?: number[]
          id?: string
          minimo_noites?: number
          nome: string
          pessoas_incluidas?: number
          prioridade?: number
          tenant_id?: string
          tipo_id: string
          updated_at?: string
          valor_adulto_extra?: number
          valor_crianca?: number
          valor_diaria: number
          vigencia_ate: string
          vigencia_de: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          dias_semana?: number[]
          id?: string
          minimo_noites?: number
          nome?: string
          pessoas_incluidas?: number
          prioridade?: number
          tenant_id?: string
          tipo_id?: string
          updated_at?: string
          valor_adulto_extra?: number
          valor_crianca?: number
          valor_diaria?: number
          vigencia_ate?: string
          vigencia_de?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_tarifas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_tarifas_tipo_fk"
            columns: ["tipo_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "hs_tipos_uh"
            referencedColumns: ["id", "tenant_id"]
          },
        ]
      }
      hs_tipos_uh: {
        Row: {
          ativo: boolean
          capacidade_adultos: number
          capacidade_criancas: number
          comodidades: string[]
          created_at: string
          descricao: string | null
          filial_id: string
          id: string
          nome: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          capacidade_adultos?: number
          capacidade_criancas?: number
          comodidades?: string[]
          created_at?: string
          descricao?: string | null
          filial_id: string
          id?: string
          nome: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          capacidade_adultos?: number
          capacidade_criancas?: number
          comodidades?: string[]
          created_at?: string
          descricao?: string | null
          filial_id?: string
          id?: string
          nome?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_tipos_uh_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_tipos_uh_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hs_uhs: {
        Row: {
          andar: string | null
          ativo: boolean
          created_at: string
          filial_id: string
          id: string
          interditada: boolean
          motivo_interdicao: string | null
          numero: string
          situacao_limpeza: string
          tenant_id: string
          tipo_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          andar?: string | null
          ativo?: boolean
          created_at?: string
          filial_id: string
          id?: string
          interditada?: boolean
          motivo_interdicao?: string | null
          numero: string
          situacao_limpeza?: string
          tenant_id?: string
          tipo_id: string
          updated_at?: string
        }
        Update: {
          andar?: string | null
          ativo?: boolean
          created_at?: string
          filial_id?: string
          id?: string
          interditada?: boolean
          motivo_interdicao?: string | null
          numero?: string
          situacao_limpeza?: string
          tenant_id?: string
          tipo_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hs_uhs_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "hs_uhs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hs_uhs_tipo_fk"
            columns: ["tipo_id", "filial_id"]
            isOneToOne: false
            referencedRelation: "hs_tipos_uh"
            referencedColumns: ["id", "filial_id"]
          },
        ]
      }
      icms_uf_destino: {
        Row: {
          aliquota_interna: number
          atualizado_em: string
          atualizado_por: string | null
          fcp: number
          id: string
          metodo: string
          tenant_id: string
          uf: string
        }
        ComputedFields: never
        Insert: {
          aliquota_interna: number
          atualizado_em?: string
          atualizado_por?: string | null
          fcp?: number
          id?: string
          metodo: string
          tenant_id: string
          uf: string
        }
        Update: {
          aliquota_interna?: number
          atualizado_em?: string
          atualizado_por?: string | null
          fcp?: number
          id?: string
          metodo?: string
          tenant_id?: string
          uf?: string
        }
        Relationships: [
          {
            foreignKeyName: "icms_uf_destino_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      importacoes: {
        Row: {
          arquivo: string | null
          atualizados: number
          created_at: string
          criados: number
          id: string
          linhas: number
          tenant_id: string
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          atualizados?: number
          created_at?: string
          criados?: number
          id?: string
          linhas: number
          tenant_id?: string
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          arquivo?: string | null
          atualizados?: number
          created_at?: string
          criados?: number
          id?: string
          linhas?: number
          tenant_id?: string
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "importacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventario_itens: {
        Row: {
          created_at: string
          custo_unitario: number
          id: string
          inventario_id: string
          observacao: string | null
          produto_id: string
          quantidade_contada: number | null
          quantidade_sistema: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_unitario?: number
          id?: string
          inventario_id: string
          observacao?: string | null
          produto_id: string
          quantidade_contada?: number | null
          quantidade_sistema?: number
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custo_unitario?: number
          id?: string
          inventario_id?: string
          observacao?: string | null
          produto_id?: string
          quantidade_contada?: number | null
          quantidade_sistema?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventario_itens_inventario_id_fkey"
            columns: ["inventario_id"]
            isOneToOne: false
            referencedRelation: "inventarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      inventarios: {
        Row: {
          aplicado_em: string | null
          created_at: string
          deposito_id: string
          descricao: string | null
          id: string
          observacao: string | null
          situacao: string
          tenant_id: string
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          aplicado_em?: string | null
          created_at?: string
          deposito_id: string
          descricao?: string | null
          id?: string
          observacao?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          aplicado_em?: string | null
          created_at?: string
          deposito_id?: string
          descricao?: string | null
          id?: string
          observacao?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventarios_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
        ]
      }
      link_acesso_usuarios: {
        Row: {
          acessos: number
          link_id: string | null
          link_slug: string
          origem: string
          primeiro_em: string
          tenant_id: string
          ultimo_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acessos?: number
          link_id?: string | null
          link_slug: string
          origem: string
          primeiro_em?: string
          tenant_id: string
          ultimo_em?: string
          user_id: string
        }
        Update: {
          acessos?: number
          link_id?: string | null
          link_slug?: string
          origem?: string
          primeiro_em?: string
          tenant_id?: string
          ultimo_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "link_acesso_usuarios_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "empresa_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "link_acesso_usuarios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "link_acesso_usuarios_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_equipamentos: {
        Row: {
          ativo: boolean
          categoria: string | null
          codigo: string | null
          created_at: string
          custo_manutencao: number
          filial_id: string | null
          id: string
          marca: string | null
          modelo: string | null
          nome: string
          numero_serie: string | null
          observacoes: string | null
          quantidade: number
          situacao: string
          tenant_id: string
          updated_at: string
          valor_aquisicao: number
          valor_caucao: number
          valor_diaria: number
          valor_mensal: number
          valor_semanal: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          codigo?: string | null
          created_at?: string
          custo_manutencao?: number
          filial_id?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          nome: string
          numero_serie?: string | null
          observacoes?: string | null
          quantidade?: number
          situacao?: string
          tenant_id: string
          updated_at?: string
          valor_aquisicao?: number
          valor_caucao?: number
          valor_diaria?: number
          valor_mensal?: number
          valor_semanal?: number
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          codigo?: string | null
          created_at?: string
          custo_manutencao?: number
          filial_id?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          nome?: string
          numero_serie?: string | null
          observacoes?: string | null
          quantidade?: number
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor_aquisicao?: number
          valor_caucao?: number
          valor_diaria?: number
          valor_mensal?: number
          valor_semanal?: number
        }
        Relationships: []
      }
      locacao_itens: {
        Row: {
          created_at: string
          dias: number
          equipamento_id: string
          id: string
          locacao_id: string
          quantidade: number
          tenant_id: string
          total: number
          valor_diaria: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dias?: number
          equipamento_id: string
          id?: string
          locacao_id: string
          quantidade?: number
          tenant_id?: string
          total?: number
          valor_diaria?: number
        }
        Update: {
          created_at?: string
          dias?: number
          equipamento_id?: string
          id?: string
          locacao_id?: string
          quantidade?: number
          tenant_id?: string
          total?: number
          valor_diaria?: number
        }
        Relationships: [
          {
            foreignKeyName: "locacao_itens_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "locacao_equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_itens_locacao_id_fkey"
            columns: ["locacao_id"]
            isOneToOne: false
            referencedRelation: "locacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_manutencoes: {
        Row: {
          created_at: string
          custo: number
          descricao: string
          equipamento_id: string
          id: string
          plano_id: string | null
          realizada_em: string
          responsavel: string | null
          tenant_id: string
          tipo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo?: number
          descricao: string
          equipamento_id: string
          id?: string
          plano_id?: string | null
          realizada_em: string
          responsavel?: string | null
          tenant_id?: string
          tipo: string
          usuario_id?: string
        }
        Update: {
          created_at?: string
          custo?: number
          descricao?: string
          equipamento_id?: string
          id?: string
          plano_id?: string | null
          realizada_em?: string
          responsavel?: string | null
          tenant_id?: string
          tipo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "locacao_manutencoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "locacao_equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_manutencoes_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "locacao_planos_manutencao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_manutencoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_planos_manutencao: {
        Row: {
          ativo: boolean
          created_at: string
          equipamento_id: string
          id: string
          intervalo_dias: number
          nome: string
          referencia_em: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          equipamento_id: string
          id?: string
          intervalo_dias: number
          nome: string
          referencia_em?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          equipamento_id?: string
          id?: string
          intervalo_dias?: number
          nome?: string
          referencia_em?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "locacao_planos_manutencao_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "locacao_equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_planos_manutencao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_vistoria_avarias: {
        Row: {
          created_at: string
          descricao: string
          id: string
          perda_total: boolean
          tenant_id: string
          valor: number
          vistoria_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao: string
          id?: string
          perda_total?: boolean
          tenant_id?: string
          valor: number
          vistoria_id: string
        }
        Update: {
          created_at?: string
          descricao?: string
          id?: string
          perda_total?: boolean
          tenant_id?: string
          valor?: number
          vistoria_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "locacao_vistoria_avarias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_vistoria_avarias_vistoria_id_fkey"
            columns: ["vistoria_id"]
            isOneToOne: false
            referencedRelation: "locacao_vistorias"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_vistorias: {
        Row: {
          created_at: string
          equipamento_id: string
          id: string
          locacao_id: string
          observacoes: string | null
          realizada_em: string
          situacao: string
          tenant_id: string
          usuario_id: string
          valor_avarias: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          equipamento_id: string
          id?: string
          locacao_id: string
          observacoes?: string | null
          realizada_em?: string
          situacao: string
          tenant_id?: string
          usuario_id?: string
          valor_avarias?: number
        }
        Update: {
          created_at?: string
          equipamento_id?: string
          id?: string
          locacao_id?: string
          observacoes?: string | null
          realizada_em?: string
          situacao?: string
          tenant_id?: string
          usuario_id?: string
          valor_avarias?: number
        }
        Relationships: [
          {
            foreignKeyName: "locacao_vistorias_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "locacao_equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_vistorias_locacao_id_fkey"
            columns: ["locacao_id"]
            isOneToOne: false
            referencedRelation: "locacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_vistorias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacoes: {
        Row: {
          aprovada: boolean
          aprovado_em: string | null
          avarias_conta_receber_id: string | null
          caucao: number
          caucao_abatida: number
          caucao_devolver: number
          cliente_id: string | null
          conta_receber_id: string | null
          created_at: string
          devolvido_em: string | null
          dias: number
          dias_reais: number | null
          empresa_id: string | null
          entregue_em: string | null
          equipamento_id: string
          filial_id: string | null
          id: string
          inicio: string
          nfe_id: string | null
          numero: number
          obra_id: string | null
          observacao_devolucao: string | null
          observacoes: string | null
          previsao_devolucao: string | null
          situacao: Database["public"]["Enums"]["locacao_situacao"]
          solicitado_em: string
          tenant_id: string
          updated_at: string
          valor_avarias: number
          valor_diaria: number
          valor_extras: number
          valor_faturado: number
          valor_total: number
          vistoria_em: string | null
        }
        ComputedFields: never
        Insert: {
          aprovada?: boolean
          aprovado_em?: string | null
          avarias_conta_receber_id?: string | null
          caucao?: number
          caucao_abatida?: number
          caucao_devolver?: number
          cliente_id?: string | null
          conta_receber_id?: string | null
          created_at?: string
          devolvido_em?: string | null
          dias?: number
          dias_reais?: number | null
          empresa_id?: string | null
          entregue_em?: string | null
          equipamento_id: string
          filial_id?: string | null
          id?: string
          inicio?: string
          nfe_id?: string | null
          numero?: number
          obra_id?: string | null
          observacao_devolucao?: string | null
          observacoes?: string | null
          previsao_devolucao?: string | null
          situacao?: Database["public"]["Enums"]["locacao_situacao"]
          solicitado_em?: string
          tenant_id: string
          updated_at?: string
          valor_avarias?: number
          valor_diaria?: number
          valor_extras?: number
          valor_faturado?: number
          valor_total?: number
          vistoria_em?: string | null
        }
        Update: {
          aprovada?: boolean
          aprovado_em?: string | null
          avarias_conta_receber_id?: string | null
          caucao?: number
          caucao_abatida?: number
          caucao_devolver?: number
          cliente_id?: string | null
          conta_receber_id?: string | null
          created_at?: string
          devolvido_em?: string | null
          dias?: number
          dias_reais?: number | null
          empresa_id?: string | null
          entregue_em?: string | null
          equipamento_id?: string
          filial_id?: string | null
          id?: string
          inicio?: string
          nfe_id?: string | null
          numero?: number
          obra_id?: string | null
          observacao_devolucao?: string | null
          observacoes?: string | null
          previsao_devolucao?: string | null
          situacao?: Database["public"]["Enums"]["locacao_situacao"]
          solicitado_em?: string
          tenant_id?: string
          updated_at?: string
          valor_avarias?: number
          valor_diaria?: number
          valor_extras?: number
          valor_faturado?: number
          valor_total?: number
          vistoria_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "locacoes_avarias_conta_receber_id_fkey"
            columns: ["avarias_conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacoes_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "locacao_equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacoes_nfe_id_fkey"
            columns: ["nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacoes_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
        ]
      }
      login_propaganda_contagens: {
        Row: {
          cliques: number
          dia: string
          exibicoes: number
          propaganda_id: string
        }
        ComputedFields: never
        Insert: {
          cliques?: number
          dia: string
          exibicoes?: number
          propaganda_id: string
        }
        Update: {
          cliques?: number
          dia?: string
          exibicoes?: number
          propaganda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "login_propaganda_contagens_propaganda_id_fkey"
            columns: ["propaganda_id"]
            isOneToOne: false
            referencedRelation: "login_propagandas"
            referencedColumns: ["id"]
          },
        ]
      }
      login_propaganda_visitas: {
        Row: {
          dia: string
          propaganda_id: string
          tipo: string
          visitante: string
        }
        ComputedFields: never
        Insert: {
          dia: string
          propaganda_id: string
          tipo: string
          visitante: string
        }
        Update: {
          dia?: string
          propaganda_id?: string
          tipo?: string
          visitante?: string
        }
        Relationships: [
          {
            foreignKeyName: "login_propaganda_visitas_propaganda_id_fkey"
            columns: ["propaganda_id"]
            isOneToOne: false
            referencedRelation: "login_propagandas"
            referencedColumns: ["id"]
          },
        ]
      }
      login_propagandas: {
        Row: {
          ativo: boolean
          created_at: string
          criado_por: string | null
          fim: string | null
          id: string
          imagem_caminho: string
          inicio: string
          link: string | null
          ordem: number
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          fim?: string | null
          id?: string
          imagem_caminho: string
          inicio?: string
          link?: string | null
          ordem?: number
          titulo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          fim?: string | null
          id?: string
          imagem_caminho?: string
          inicio?: string
          link?: string | null
          ordem?: number
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      lr_agenda_config: {
        Row: {
          conflito_box: boolean
          conflito_lavador: boolean
          created_at: string
          exigir_recurso: boolean
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conflito_box?: boolean
          conflito_lavador?: boolean
          created_at?: string
          exigir_recurso?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          conflito_box?: boolean
          conflito_lavador?: boolean
          created_at?: string
          exigir_recurso?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_agenda_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_agenda_ocupacoes: {
        Row: {
          agendamento_id: string
          chave: string
          created_at: string
          id: string
          periodo: unknown
          recurso: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          chave: string
          created_at?: string
          id?: string
          periodo: unknown
          recurso: string
          tenant_id?: string
        }
        Update: {
          agendamento_id?: string
          chave?: string
          created_at?: string
          id?: string
          periodo?: unknown
          recurso?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_agenda_ocupacoes_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "lr_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_agenda_ocupacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_agendamento_itens: {
        Row: {
          agendamento_id: string
          created_at: string
          duracao_min: number
          id: string
          preco_estimado: number | null
          servico_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          created_at?: string
          duracao_min: number
          id?: string
          preco_estimado?: number | null
          servico_id: string
          tenant_id?: string
        }
        Update: {
          agendamento_id?: string
          created_at?: string
          duracao_min?: number
          id?: string
          preco_estimado?: number | null
          servico_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_agendamento_itens_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "lr_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_agendamento_itens_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "lr_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_agendamento_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_agendamentos: {
        Row: {
          box: string | null
          chegada_em: string | null
          cliente_id: string
          created_at: string
          criado_por: string | null
          fim: string
          id: string
          inicio: string
          lavador_id: string | null
          motivo: string | null
          observacoes: string | null
          ordem_id: string | null
          situacao: string
          tenant_id: string
          updated_at: string
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          box?: string | null
          chegada_em?: string | null
          cliente_id: string
          created_at?: string
          criado_por?: string | null
          fim: string
          id?: string
          inicio: string
          lavador_id?: string | null
          motivo?: string | null
          observacoes?: string | null
          ordem_id?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          veiculo_id: string
        }
        Update: {
          box?: string | null
          chegada_em?: string | null
          cliente_id?: string
          created_at?: string
          criado_por?: string | null
          fim?: string
          id?: string
          inicio?: string
          lavador_id?: string | null
          motivo?: string | null
          observacoes?: string | null
          ordem_id?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_agendamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_agendamentos_lavador_id_fkey"
            columns: ["lavador_id"]
            isOneToOne: false
            referencedRelation: "lr_lavadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_agendamentos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "lr_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_agendamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_agendamentos_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "lr_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_assinatura_usos: {
        Row: {
          assinatura_id: string
          created_at: string
          desfeito: boolean
          id: string
          item_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assinatura_id: string
          created_at?: string
          desfeito?: boolean
          id?: string
          item_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          assinatura_id?: string
          created_at?: string
          desfeito?: boolean
          id?: string
          item_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_assinatura_usos_assinatura_id_fkey"
            columns: ["assinatura_id"]
            isOneToOne: false
            referencedRelation: "lr_assinaturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_assinatura_usos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "lr_ordem_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_assinatura_usos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_assinaturas: {
        Row: {
          cliente_id: string
          comprado_em: string
          created_at: string
          id: string
          lavagens: number
          motivo: string | null
          plano_id: string
          servico_id: string
          situacao: string
          tenant_id: string
          updated_at: string
          valor: number
          veiculo_id: string
          vence_em: string
          venda_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          comprado_em: string
          created_at?: string
          id?: string
          lavagens: number
          motivo?: string | null
          plano_id: string
          servico_id: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor: number
          veiculo_id: string
          vence_em: string
          venda_id?: string | null
        }
        Update: {
          cliente_id?: string
          comprado_em?: string
          created_at?: string
          id?: string
          lavagens?: number
          motivo?: string | null
          plano_id?: string
          servico_id?: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor?: number
          veiculo_id?: string
          vence_em?: string
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lr_assinaturas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_assinaturas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "lr_planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_assinaturas_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "lr_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_assinaturas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_assinaturas_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "lr_veiculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_assinaturas_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: true
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_avarias: {
        Row: {
          created_at: string
          descricao: string | null
          id: string
          lugar: string
          ordem_id: string
          registrada_por: string | null
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          id?: string
          lugar: string
          ordem_id: string
          registrada_por?: string | null
          tenant_id?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          id?: string
          lugar?: string
          ordem_id?: string
          registrada_por?: string | null
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_avarias_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "lr_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_avarias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_comissoes: {
        Row: {
          aprovada_em: string | null
          aprovada_por: string | null
          base: number
          created_at: string
          forma_pagamento: string | null
          id: string
          lavador_id: string
          ordem_id: string
          pago_em: string | null
          pago_por: string | null
          pedido_id: string
          percentual: number
          situacao: string
          tenant_id: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          aprovada_em?: string | null
          aprovada_por?: string | null
          base: number
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          lavador_id: string
          ordem_id: string
          pago_em?: string | null
          pago_por?: string | null
          pedido_id: string
          percentual: number
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor: number
        }
        Update: {
          aprovada_em?: string | null
          aprovada_por?: string | null
          base?: number
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          lavador_id?: string
          ordem_id?: string
          pago_em?: string | null
          pago_por?: string | null
          pedido_id?: string
          percentual?: number
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lr_comissoes_lavador_id_fkey"
            columns: ["lavador_id"]
            isOneToOne: false
            referencedRelation: "lr_lavadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_comissoes_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: true
            referencedRelation: "lr_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_comissoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_comissoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_config: {
        Row: {
          checklist_obrigatorio: boolean
          created_at: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checklist_obrigatorio?: boolean
          created_at?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          checklist_obrigatorio?: boolean
          created_at?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_contatos: {
        Row: {
          canal: string
          cliente_id: string
          created_at: string
          feito_por: string | null
          id: string
          referencia: string
          tenant_id: string
          tipo: string
          updated_at: string
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          canal?: string
          cliente_id: string
          created_at?: string
          feito_por?: string | null
          id?: string
          referencia: string
          tenant_id?: string
          tipo: string
          updated_at?: string
          veiculo_id: string
        }
        Update: {
          canal?: string
          cliente_id?: string
          created_at?: string
          feito_por?: string | null
          id?: string
          referencia?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_contatos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_contatos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_contatos_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "lr_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_fidelidade_config: {
        Row: {
          ativo: boolean
          ativo_desde: string
          created_at: string
          lavagens_para_brinde: number
          servico_id: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          ativo_desde?: string
          created_at?: string
          lavagens_para_brinde?: number
          servico_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          ativo_desde?: string
          created_at?: string
          lavagens_para_brinde?: number
          servico_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_fidelidade_config_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "lr_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_fidelidade_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_fotos: {
        Row: {
          avaria_id: string | null
          caminho: string
          cancelada_em: string | null
          cancelada_motivo: string | null
          cancelada_por: string | null
          confirmada_em: string | null
          created_at: string
          enviada_por: string
          id: string
          mime: string
          momento: string
          nome_arquivo: string
          ordem_id: string
          situacao: string
          tamanho: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          avaria_id?: string | null
          caminho: string
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          confirmada_em?: string | null
          created_at?: string
          enviada_por?: string
          id?: string
          mime: string
          momento: string
          nome_arquivo: string
          ordem_id: string
          situacao?: string
          tamanho: number
          tenant_id?: string
        }
        Update: {
          avaria_id?: string | null
          caminho?: string
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          confirmada_em?: string | null
          created_at?: string
          enviada_por?: string
          id?: string
          mime?: string
          momento?: string
          nome_arquivo?: string
          ordem_id?: string
          situacao?: string
          tamanho?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_fotos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "lr_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_fotos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_insumo_baixas: {
        Row: {
          baixado_em: string | null
          created_at: string
          deposito_id: string
          erro: string | null
          id: string
          item_id: string
          ordem_id: string
          produto_id: string
          quantidade: number
          situacao: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baixado_em?: string | null
          created_at?: string
          deposito_id: string
          erro?: string | null
          id?: string
          item_id: string
          ordem_id: string
          produto_id: string
          quantidade: number
          situacao: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          baixado_em?: string | null
          created_at?: string
          deposito_id?: string
          erro?: string | null
          id?: string
          item_id?: string
          ordem_id?: string
          produto_id?: string
          quantidade?: number
          situacao?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_insumo_baixas_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_insumo_baixas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "lr_ordem_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_insumo_baixas_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "lr_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_insumo_baixas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_insumo_baixas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_insumo_config: {
        Row: {
          ativo: boolean
          created_at: string
          deposito_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          deposito_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          deposito_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_insumo_config_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_insumo_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_lavadores: {
        Row: {
          ativo: boolean
          comissao_percentual: number
          created_at: string
          id: string
          nome: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          comissao_percentual?: number
          created_at?: string
          id?: string
          nome: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          comissao_percentual?: number
          created_at?: string
          id?: string
          nome?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_lavadores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_mensagem_modelos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          tenant_id: string
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          tenant_id?: string
          texto: string
          tipo: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          tenant_id?: string
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_mensagem_modelos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_ordem_itens: {
        Row: {
          assinatura_id: string | null
          cobertura: string | null
          created_at: string
          id: string
          ordem_id: string
          preco_aplicado: number
          servico_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assinatura_id?: string | null
          cobertura?: string | null
          created_at?: string
          id?: string
          ordem_id: string
          preco_aplicado: number
          servico_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          assinatura_id?: string | null
          cobertura?: string | null
          created_at?: string
          id?: string
          ordem_id?: string
          preco_aplicado?: number
          servico_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_ordem_itens_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "lr_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_ordem_itens_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "lr_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_ordem_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_ordens: {
        Row: {
          box: string | null
          checklist_em: string | null
          checklist_por: string | null
          checklist_sem_avarias: boolean | null
          cliente_id: string
          created_at: string
          created_by: string | null
          entrada_em: string
          entregue_em: string | null
          id: string
          lavador_id: string | null
          motivo_cancelamento: string | null
          observacoes: string | null
          pronto_em: string | null
          situacao: string
          tenant_id: string
          updated_at: string
          veiculo_id: string
          venda_id: string | null
        }
        ComputedFields: never
        Insert: {
          box?: string | null
          checklist_em?: string | null
          checklist_por?: string | null
          checklist_sem_avarias?: boolean | null
          cliente_id: string
          created_at?: string
          created_by?: string | null
          entrada_em?: string
          entregue_em?: string | null
          id?: string
          lavador_id?: string | null
          motivo_cancelamento?: string | null
          observacoes?: string | null
          pronto_em?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          veiculo_id: string
          venda_id?: string | null
        }
        Update: {
          box?: string | null
          checklist_em?: string | null
          checklist_por?: string | null
          checklist_sem_avarias?: boolean | null
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          entrada_em?: string
          entregue_em?: string | null
          id?: string
          lavador_id?: string | null
          motivo_cancelamento?: string | null
          observacoes?: string | null
          pronto_em?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          veiculo_id?: string
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lr_ordens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_ordens_lavador_id_fkey"
            columns: ["lavador_id"]
            isOneToOne: false
            referencedRelation: "lr_lavadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_ordens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_ordens_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "lr_veiculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_ordens_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_planos: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          lavagens: number
          nome: string
          preco: number
          produto_id: string
          servico_id: string
          tenant_id: string
          tipo: string | null
          updated_at: string
          validade_dias: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          lavagens: number
          nome: string
          preco: number
          produto_id: string
          servico_id: string
          tenant_id?: string
          tipo?: string | null
          updated_at?: string
          validade_dias?: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          lavagens?: number
          nome?: string
          preco?: number
          produto_id?: string
          servico_id?: string
          tenant_id?: string
          tipo?: string | null
          updated_at?: string
          validade_dias?: number
        }
        Relationships: [
          {
            foreignKeyName: "lr_planos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_planos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "lr_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_planos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_servico_insumos: {
        Row: {
          created_at: string
          id: string
          produto_id: string
          quantidade: number
          servico_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          produto_id: string
          quantidade: number
          servico_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          produto_id?: string
          quantidade?: number
          servico_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_servico_insumos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_servico_insumos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "lr_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_servico_insumos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_servico_precos: {
        Row: {
          created_at: string
          id: string
          preco: number
          servico_id: string
          tenant_id: string
          tipo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          preco: number
          servico_id: string
          tenant_id?: string
          tipo?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          preco?: number
          servico_id?: string
          tenant_id?: string
          tipo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_servico_precos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "lr_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_servico_precos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_servicos: {
        Row: {
          ativo: boolean
          categoria: string
          created_at: string
          duracao_min: number
          id: string
          nome: string
          produto_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          duracao_min?: number
          id?: string
          nome: string
          produto_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          duracao_min?: number
          id?: string
          nome?: string
          produto_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_servicos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_servicos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_veiculos: {
        Row: {
          ativo: boolean
          cliente_id: string
          cor: string | null
          created_at: string
          fabricante: string
          id: string
          identificacao: string
          modelo: string
          observacoes: string | null
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cliente_id: string
          cor?: string | null
          created_at?: string
          fabricante: string
          id?: string
          identificacao: string
          modelo: string
          observacoes?: string | null
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cliente_id?: string
          cor?: string | null
          created_at?: string
          fabricante?: string
          id?: string
          identificacao?: string
          modelo?: string
          observacoes?: string | null
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_veiculos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_veiculos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_personalizado: {
        Row: {
          config: NonNullable<Json>
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "menu_personalizado_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mesa_reservas: {
        Row: {
          created_at: string
          criada_por: string | null
          id: string
          mesa_id: string
          nome: string
          observacao: string | null
          pessoas: number | null
          reservada_para: string
          situacao: string
          telefone: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criada_por?: string | null
          id?: string
          mesa_id: string
          nome: string
          observacao?: string | null
          pessoas?: number | null
          reservada_para: string
          situacao?: string
          telefone?: string | null
          tenant_id: string
        }
        Update: {
          created_at?: string
          criada_por?: string | null
          id?: string
          mesa_id?: string
          nome?: string
          observacao?: string | null
          pessoas?: number | null
          reservada_para?: string
          situacao?: string
          telefone?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mesa_reservas_mesa_fk"
            columns: ["mesa_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "mesas"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "mesa_reservas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mesas: {
        Row: {
          ativa: boolean
          bloqueada: boolean
          bloqueada_em: string | null
          bloqueio_motivo: string | null
          capacidade: number | null
          created_at: string
          filial_id: string | null
          id: string
          numero: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          bloqueada?: boolean
          bloqueada_em?: string | null
          bloqueio_motivo?: string | null
          capacidade?: number | null
          created_at?: string
          filial_id?: string | null
          id?: string
          numero: string
          tenant_id: string
        }
        Update: {
          ativa?: boolean
          bloqueada?: boolean
          bloqueada_em?: string | null
          bloqueio_motivo?: string | null
          capacidade?: number | null
          created_at?: string
          filial_id?: string | null
          id?: string
          numero?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mesas_filial_fk"
            columns: ["filial_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "mesas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mf_apontamentos: {
        Row: {
          chave_idempotente: string
          created_at: string
          id: string
          minutos: number | null
          ordem_etapa_id: string | null
          ordem_id: string
          quantidade_boa: number
          refugo: number
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          chave_idempotente: string
          created_at?: string
          id?: string
          minutos?: number | null
          ordem_etapa_id?: string | null
          ordem_id: string
          quantidade_boa?: number
          refugo?: number
          tenant_id?: string
          usuario_id?: string | null
        }
        Update: {
          chave_idempotente?: string
          created_at?: string
          id?: string
          minutos?: number | null
          ordem_etapa_id?: string | null
          ordem_id?: string
          quantidade_boa?: number
          refugo?: number
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mf_apontamentos_ordem_etapa_id_fkey"
            columns: ["ordem_etapa_id"]
            isOneToOne: false
            referencedRelation: "mf_ordem_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_apontamentos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "mf_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_apontamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mf_bom_itens: {
        Row: {
          bom_id: string
          created_at: string
          id: string
          insumo_id: string
          perda_percentual: number
          quantidade: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          bom_id: string
          created_at?: string
          id?: string
          insumo_id: string
          perda_percentual?: number
          quantidade: number
          tenant_id?: string
        }
        Update: {
          bom_id?: string
          created_at?: string
          id?: string
          insumo_id?: string
          perda_percentual?: number
          quantidade?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mf_bom_itens_bom_id_fkey"
            columns: ["bom_id"]
            isOneToOne: false
            referencedRelation: "mf_boms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_bom_itens_insumo_id_fkey"
            columns: ["insumo_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_bom_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mf_boms: {
        Row: {
          created_at: string
          id: string
          produto_id: string
          rendimento: number
          rotulo: string | null
          situacao: string
          tenant_id: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          produto_id: string
          rendimento?: number
          rotulo?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          versao: number
        }
        Update: {
          created_at?: string
          id?: string
          produto_id?: string
          rendimento?: number
          rotulo?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "mf_boms_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_boms_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mf_entregas: {
        Row: {
          concluida_em: string | null
          created_at: string
          criada_por: string | null
          data: string
          endereco: string
          hora: string | null
          id: string
          observacoes: string | null
          ordem_id: string
          responsavel: string | null
          situacao: string
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concluida_em?: string | null
          created_at?: string
          criada_por?: string | null
          data: string
          endereco: string
          hora?: string | null
          id?: string
          observacoes?: string | null
          ordem_id: string
          responsavel?: string | null
          situacao?: string
          tenant_id?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          concluida_em?: string | null
          created_at?: string
          criada_por?: string | null
          data?: string
          endereco?: string
          hora?: string | null
          id?: string
          observacoes?: string | null
          ordem_id?: string
          responsavel?: string | null
          situacao?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mf_entregas_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "mf_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_entregas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mf_etapas: {
        Row: {
          ativo: boolean
          created_at: string
          custo_hora: number
          id: string
          nome: string
          ordem: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          custo_hora?: number
          id?: string
          nome: string
          ordem?: number
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          custo_hora?: number
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mf_etapas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mf_ordem_etapas: {
        Row: {
          created_at: string
          custo_hora: number
          id: string
          minutos_apontados: number
          nome: string
          ordem: number
          ordem_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_hora?: number
          id?: string
          minutos_apontados?: number
          nome: string
          ordem?: number
          ordem_id: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          custo_hora?: number
          id?: string
          minutos_apontados?: number
          nome?: string
          ordem?: number
          ordem_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mf_ordem_etapas_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "mf_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_ordem_etapas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mf_ordem_insumos: {
        Row: {
          created_at: string
          custo_consumido: number
          custo_unitario_padrao: number
          id: string
          insumo_id: string
          ordem_id: string
          perda_percentual: number
          quantidade_base: number
          quantidade_consumida: number
          quantidade_planejada: number
          quantidade_reservada: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_consumido?: number
          custo_unitario_padrao?: number
          id?: string
          insumo_id: string
          ordem_id: string
          perda_percentual?: number
          quantidade_base: number
          quantidade_consumida?: number
          quantidade_planejada: number
          quantidade_reservada?: number
          tenant_id?: string
        }
        Update: {
          created_at?: string
          custo_consumido?: number
          custo_unitario_padrao?: number
          id?: string
          insumo_id?: string
          ordem_id?: string
          perda_percentual?: number
          quantidade_base?: number
          quantidade_consumida?: number
          quantidade_planejada?: number
          quantidade_reservada?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mf_ordem_insumos_insumo_id_fkey"
            columns: ["insumo_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_ordem_insumos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "mf_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_ordem_insumos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mf_ordens: {
        Row: {
          acabamento: string | null
          bom_id: string | null
          concluida_em: string | null
          created_at: string
          criada_por: string | null
          custo_a_alocar: number
          custo_mao_obra_apontada: number
          custo_padrao: number
          custo_real: number
          deposito_destino_id: string | null
          deposito_insumos_id: string
          descricao: string
          entrada_estoque: boolean
          id: string
          liberada_em: string | null
          mao_de_obra: number
          medidas: string | null
          numero: number
          pedido_id: string | null
          prazo: string | null
          produto_id: string | null
          quantidade_planejada: number
          quantidade_produzida: number
          quantidade_refugo: number
          situacao: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acabamento?: string | null
          bom_id?: string | null
          concluida_em?: string | null
          created_at?: string
          criada_por?: string | null
          custo_a_alocar?: number
          custo_mao_obra_apontada?: number
          custo_padrao?: number
          custo_real?: number
          deposito_destino_id?: string | null
          deposito_insumos_id: string
          descricao: string
          entrada_estoque?: boolean
          id?: string
          liberada_em?: string | null
          mao_de_obra?: number
          medidas?: string | null
          numero: number
          pedido_id?: string | null
          prazo?: string | null
          produto_id?: string | null
          quantidade_planejada: number
          quantidade_produzida?: number
          quantidade_refugo?: number
          situacao?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          acabamento?: string | null
          bom_id?: string | null
          concluida_em?: string | null
          created_at?: string
          criada_por?: string | null
          custo_a_alocar?: number
          custo_mao_obra_apontada?: number
          custo_padrao?: number
          custo_real?: number
          deposito_destino_id?: string | null
          deposito_insumos_id?: string
          descricao?: string
          entrada_estoque?: boolean
          id?: string
          liberada_em?: string | null
          mao_de_obra?: number
          medidas?: string | null
          numero?: number
          pedido_id?: string | null
          prazo?: string | null
          produto_id?: string | null
          quantidade_planejada?: number
          quantidade_produzida?: number
          quantidade_refugo?: number
          situacao?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mf_ordens_bom_id_fkey"
            columns: ["bom_id"]
            isOneToOne: false
            referencedRelation: "mf_boms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_ordens_deposito_destino_id_fkey"
            columns: ["deposito_destino_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_ordens_deposito_insumos_id_fkey"
            columns: ["deposito_insumos_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_ordens_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_ordens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mf_ordens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      modelo_negocio: {
        Row: {
          custo_equipe_mensal: number
          custo_infra_mensal: number
          custo_marketing_mensal: number
          id: string
          investimento_realizado: number
          meta_clientes_ano1: number
          meta_clientes_ano2: number
          observacoes: string | null
          preco_filial_extra: number
          preco_implantacao: number
          preco_mensal_loja: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          custo_equipe_mensal?: number
          custo_infra_mensal?: number
          custo_marketing_mensal?: number
          id?: string
          investimento_realizado?: number
          meta_clientes_ano1?: number
          meta_clientes_ano2?: number
          observacoes?: string | null
          preco_filial_extra?: number
          preco_implantacao?: number
          preco_mensal_loja?: number
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          custo_equipe_mensal?: number
          custo_infra_mensal?: number
          custo_marketing_mensal?: number
          id?: string
          investimento_realizado?: number
          meta_clientes_ano1?: number
          meta_clientes_ano2?: number
          observacoes?: string | null
          preco_filial_extra?: number
          preco_implantacao?: number
          preco_mensal_loja?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      motoristas: {
        Row: {
          ativo: boolean
          categoria_cnh: string | null
          cnh: string | null
          created_at: string
          empresa_id: string
          filial_id: string | null
          id: string
          nome: string
          observacao: string | null
          telefone: string | null
          tenant_id: string
          ultima_lat: number | null
          ultima_lng: number | null
          ultima_posicao_em: string | null
          updated_at: string
          user_id: string | null
          validade_cnh: string | null
          veiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria_cnh?: string | null
          cnh?: string | null
          created_at?: string
          empresa_id: string
          filial_id?: string | null
          id?: string
          nome: string
          observacao?: string | null
          telefone?: string | null
          tenant_id?: string
          ultima_lat?: number | null
          ultima_lng?: number | null
          ultima_posicao_em?: string | null
          updated_at?: string
          user_id?: string | null
          validade_cnh?: string | null
          veiculo_id?: string | null
        }
        Update: {
          ativo?: boolean
          categoria_cnh?: string | null
          cnh?: string | null
          created_at?: string
          empresa_id?: string
          filial_id?: string | null
          id?: string
          nome?: string
          observacao?: string | null
          telefone?: string | null
          tenant_id?: string
          ultima_lat?: number | null
          ultima_lng?: number | null
          ultima_posicao_em?: string | null
          updated_at?: string
          user_id?: string | null
          validade_cnh?: string | null
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "motoristas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "motoristas_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "motoristas_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      nfce_config: {
        Row: {
          contingencia_ativa: boolean
          created_at: string
          csc_id: string | null
          csc_token: string | null
          fiscal_config_id: string
          id: string
          proximo_numero: number
          serie: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contingencia_ativa?: boolean
          created_at?: string
          csc_id?: string | null
          csc_token?: string | null
          fiscal_config_id: string
          id?: string
          proximo_numero?: number
          serie?: number
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          contingencia_ativa?: boolean
          created_at?: string
          csc_id?: string | null
          csc_token?: string | null
          fiscal_config_id?: string
          id?: string
          proximo_numero?: number
          serie?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nfce_config_fiscal_config_id_fkey"
            columns: ["fiscal_config_id"]
            isOneToOne: true
            referencedRelation: "fiscal_config"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe: {
        Row: {
          ajusta_nfe_id: string | null
          ambiente: string
          autorizada_em: string | null
          base_icms: number
          base_icms_st: number
          cancelada_em: string | null
          cfop: string | null
          chave: string | null
          cliente_id: string | null
          codigo_servico: string | null
          comanda_id: string | null
          complementa_nfe_id: string | null
          compra_id: string | null
          contingencia: boolean
          created_at: string
          deposito_id: string | null
          destinatario: Json | null
          emitente: Json | null
          emitida_em: string | null
          empresa_id: string | null
          filial_id: string | null
          fornecedor_id: string | null
          ibs_cbs_efeito: string | null
          id: string
          impostos_calculados_em: string | null
          iss_retido: boolean
          locacao_id: string | null
          mensagem: string | null
          modelo: string
          motivo_cancelamento: string | null
          municipio_prestacao: string | null
          natureza_operacao: string
          numero: number | null
          pdf_url: string | null
          pedido_id: string | null
          pendencias: string[]
          protocolo: string | null
          provider: string | null
          provider_id: string | null
          provider_status: string | null
          proxima_tentativa_em: string | null
          retorno: Json | null
          serie: number
          situacao: string
          tenant_id: string
          tentativas: number
          tp_emis: number
          transmitida_em: string | null
          updated_at: string
          valor_cbs: number
          valor_cofins: number
          valor_desconto: number
          valor_frete: number
          valor_ibs: number
          valor_icms: number
          valor_icms_st: number
          valor_iss: number
          valor_outras_despesas: number
          valor_pis: number
          valor_produtos: number
          valor_total: number
          xml_url: string | null
        }
        ComputedFields: never
        Insert: {
          ajusta_nfe_id?: string | null
          ambiente?: string
          autorizada_em?: string | null
          base_icms?: number
          base_icms_st?: number
          cancelada_em?: string | null
          cfop?: string | null
          chave?: string | null
          cliente_id?: string | null
          codigo_servico?: string | null
          comanda_id?: string | null
          complementa_nfe_id?: string | null
          compra_id?: string | null
          contingencia?: boolean
          created_at?: string
          deposito_id?: string | null
          destinatario?: Json | null
          emitente?: Json | null
          emitida_em?: string | null
          empresa_id?: string | null
          filial_id?: string | null
          fornecedor_id?: string | null
          ibs_cbs_efeito?: string | null
          id?: string
          impostos_calculados_em?: string | null
          iss_retido?: boolean
          locacao_id?: string | null
          mensagem?: string | null
          modelo?: string
          motivo_cancelamento?: string | null
          municipio_prestacao?: string | null
          natureza_operacao?: string
          numero?: number | null
          pdf_url?: string | null
          pedido_id?: string | null
          pendencias?: string[]
          protocolo?: string | null
          provider?: string | null
          provider_id?: string | null
          provider_status?: string | null
          proxima_tentativa_em?: string | null
          retorno?: Json | null
          serie?: number
          situacao?: string
          tenant_id?: string
          tentativas?: number
          tp_emis?: number
          transmitida_em?: string | null
          updated_at?: string
          valor_cbs?: number
          valor_cofins?: number
          valor_desconto?: number
          valor_frete?: number
          valor_ibs?: number
          valor_icms?: number
          valor_icms_st?: number
          valor_iss?: number
          valor_outras_despesas?: number
          valor_pis?: number
          valor_produtos?: number
          valor_total?: number
          xml_url?: string | null
        }
        Update: {
          ajusta_nfe_id?: string | null
          ambiente?: string
          autorizada_em?: string | null
          base_icms?: number
          base_icms_st?: number
          cancelada_em?: string | null
          cfop?: string | null
          chave?: string | null
          cliente_id?: string | null
          codigo_servico?: string | null
          comanda_id?: string | null
          complementa_nfe_id?: string | null
          compra_id?: string | null
          contingencia?: boolean
          created_at?: string
          deposito_id?: string | null
          destinatario?: Json | null
          emitente?: Json | null
          emitida_em?: string | null
          empresa_id?: string | null
          filial_id?: string | null
          fornecedor_id?: string | null
          ibs_cbs_efeito?: string | null
          id?: string
          impostos_calculados_em?: string | null
          iss_retido?: boolean
          locacao_id?: string | null
          mensagem?: string | null
          modelo?: string
          motivo_cancelamento?: string | null
          municipio_prestacao?: string | null
          natureza_operacao?: string
          numero?: number | null
          pdf_url?: string | null
          pedido_id?: string | null
          pendencias?: string[]
          protocolo?: string | null
          provider?: string | null
          provider_id?: string | null
          provider_status?: string | null
          proxima_tentativa_em?: string | null
          retorno?: Json | null
          serie?: number
          situacao?: string
          tenant_id?: string
          tentativas?: number
          tp_emis?: number
          transmitida_em?: string | null
          updated_at?: string
          valor_cbs?: number
          valor_cofins?: number
          valor_desconto?: number
          valor_frete?: number
          valor_ibs?: number
          valor_icms?: number
          valor_icms_st?: number
          valor_iss?: number
          valor_outras_despesas?: number
          valor_pis?: number
          valor_produtos?: number
          valor_total?: number
          xml_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nfe_ajusta_nfe_id_fkey"
            columns: ["ajusta_nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_comanda_id_fkey"
            columns: ["comanda_id"]
            isOneToOne: false
            referencedRelation: "comandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_complementa_nfe_id_fkey"
            columns: ["complementa_nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_locacao_id_fkey"
            columns: ["locacao_id"]
            isOneToOne: false
            referencedRelation: "locacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_contingencia: {
        Row: {
          autorizador: string
          empresa_id: string
          entrou_em: string
          id: string
          justificativa: string
          saiu_em: string | null
          tenant_id: string
          tp_emis: number
          usuario_entrada: string
          usuario_saida: string | null
        }
        ComputedFields: never
        Insert: {
          autorizador: string
          empresa_id: string
          entrou_em?: string
          id?: string
          justificativa: string
          saiu_em?: string | null
          tenant_id: string
          tp_emis: number
          usuario_entrada: string
          usuario_saida?: string | null
        }
        Update: {
          autorizador?: string
          empresa_id?: string
          entrou_em?: string
          id?: string
          justificativa?: string
          saiu_em?: string | null
          tenant_id?: string
          tp_emis?: number
          usuario_entrada?: string
          usuario_saida?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nfe_contingencia_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_dist_documentos: {
        Row: {
          ambiente: string
          atualizado_em: string
          cancelada: boolean
          chave_acesso: string
          cnpj: string
          emissao: string | null
          emitente: string | null
          emitente_cnpj: string | null
          nsu: string
          tenant_id: string
          tipo: string
          valor: number | null
          xml: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          atualizado_em?: string
          cancelada?: boolean
          chave_acesso: string
          cnpj: string
          emissao?: string | null
          emitente?: string | null
          emitente_cnpj?: string | null
          nsu: string
          tenant_id: string
          tipo: string
          valor?: number | null
          xml?: string | null
        }
        Update: {
          ambiente?: string
          atualizado_em?: string
          cancelada?: boolean
          chave_acesso?: string
          cnpj?: string
          emissao?: string | null
          emitente?: string | null
          emitente_cnpj?: string | null
          nsu?: string
          tenant_id?: string
          tipo?: string
          valor?: number | null
          xml?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nfe_dist_documentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_dist_estado: {
        Row: {
          ambiente: string
          bloqueado_ate: string | null
          chave_consultas: number
          chave_janela: string | null
          cnpj: string
          max_nsu: string | null
          mensagem: string | null
          nsu_recusado: string | null
          tenant_id: string
          ult_nsu: string
          ultima_consulta: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          bloqueado_ate?: string | null
          chave_consultas?: number
          chave_janela?: string | null
          cnpj: string
          max_nsu?: string | null
          mensagem?: string | null
          nsu_recusado?: string | null
          tenant_id: string
          ult_nsu?: string
          ultima_consulta?: string | null
        }
        Update: {
          ambiente?: string
          bloqueado_ate?: string | null
          chave_consultas?: number
          chave_janela?: string | null
          cnpj?: string
          max_nsu?: string | null
          mensagem?: string | null
          nsu_recusado?: string | null
          tenant_id?: string
          ult_nsu?: string
          ultima_consulta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nfe_dist_estado_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_entrada_produtos: {
        Row: {
          codigo_barras: string | null
          codigo_fornecedor: string
          created_at: string
          fornecedor_id: string | null
          id: string
          produto_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo_barras?: string | null
          codigo_fornecedor: string
          created_at?: string
          fornecedor_id?: string | null
          id?: string
          produto_id: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          codigo_barras?: string | null
          codigo_fornecedor?: string
          created_at?: string
          fornecedor_id?: string | null
          id?: string
          produto_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nfe_entrada_produtos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_entrada_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_entrada_produtos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_eventos: {
        Row: {
          ambiente: string
          ano: number | null
          atualizado_em: string
          criado_em: string
          empresa_id: string | null
          id: string
          mensagem: string | null
          nfe_id: string | null
          numero_final: number | null
          numero_inicial: number | null
          protocolo: string | null
          provider_id: string | null
          retorno: Json | null
          sequencia: number | null
          serie: number | null
          situacao: string
          tenant_id: string
          texto: string
          tipo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ambiente?: string
          ano?: number | null
          atualizado_em?: string
          criado_em?: string
          empresa_id?: string | null
          id?: string
          mensagem?: string | null
          nfe_id?: string | null
          numero_final?: number | null
          numero_inicial?: number | null
          protocolo?: string | null
          provider_id?: string | null
          retorno?: Json | null
          sequencia?: number | null
          serie?: number | null
          situacao?: string
          tenant_id: string
          texto: string
          tipo: string
          usuario_id: string
        }
        Update: {
          ambiente?: string
          ano?: number | null
          atualizado_em?: string
          criado_em?: string
          empresa_id?: string | null
          id?: string
          mensagem?: string | null
          nfe_id?: string | null
          numero_final?: number | null
          numero_inicial?: number | null
          protocolo?: string | null
          provider_id?: string | null
          retorno?: Json | null
          sequencia?: number | null
          serie?: number | null
          situacao?: string
          tenant_id?: string
          texto?: string
          tipo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nfe_eventos_nfe_id_fkey"
            columns: ["nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_itens: {
        Row: {
          aliquota_cofins: number
          aliquota_icms: number
          aliquota_iss: number
          aliquota_pis: number
          base_icms: number
          base_icms_st: number
          cfop: string | null
          codigo: string | null
          created_at: string
          cst_cofins: string | null
          cst_csosn: string | null
          cst_pis: string | null
          custo_unitario: number
          desconto: number
          descricao: string
          id: string
          ncm: string | null
          nfe_id: string
          preco_unitario: number
          produto_id: string | null
          quantidade: number
          tenant_id: string
          total: number
          unidade: string | null
          valor_cofins: number
          valor_icms: number
          valor_icms_st: number
          valor_iss: number
          valor_pis: number
        }
        ComputedFields: never
        Insert: {
          aliquota_cofins?: number
          aliquota_icms?: number
          aliquota_iss?: number
          aliquota_pis?: number
          base_icms?: number
          base_icms_st?: number
          cfop?: string | null
          codigo?: string | null
          created_at?: string
          cst_cofins?: string | null
          cst_csosn?: string | null
          cst_pis?: string | null
          custo_unitario?: number
          desconto?: number
          descricao: string
          id?: string
          ncm?: string | null
          nfe_id: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade?: number
          tenant_id?: string
          total?: number
          unidade?: string | null
          valor_cofins?: number
          valor_icms?: number
          valor_icms_st?: number
          valor_iss?: number
          valor_pis?: number
        }
        Update: {
          aliquota_cofins?: number
          aliquota_icms?: number
          aliquota_iss?: number
          aliquota_pis?: number
          base_icms?: number
          base_icms_st?: number
          cfop?: string | null
          codigo?: string | null
          created_at?: string
          cst_cofins?: string | null
          cst_csosn?: string | null
          cst_pis?: string | null
          custo_unitario?: number
          desconto?: number
          descricao?: string
          id?: string
          ncm?: string | null
          nfe_id?: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade?: number
          tenant_id?: string
          total?: number
          unidade?: string | null
          valor_cofins?: number
          valor_icms?: number
          valor_icms_st?: number
          valor_iss?: number
          valor_pis?: number
        }
        Relationships: [
          {
            foreignKeyName: "nfe_itens_nfe_id_fkey"
            columns: ["nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_manifestacoes: {
        Row: {
          ambiente: string
          autor_id: string | null
          chave_acesso: string
          cnpj: string
          created_at: string
          emitente: string | null
          id: string
          justificativa: string | null
          mensagem: string | null
          protocolo: string | null
          provider_id: string | null
          status: string
          tenant_id: string
          tipo_evento: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          autor_id?: string | null
          chave_acesso: string
          cnpj: string
          created_at?: string
          emitente?: string | null
          id?: string
          justificativa?: string | null
          mensagem?: string | null
          protocolo?: string | null
          provider_id?: string | null
          status: string
          tenant_id: string
          tipo_evento: string
          valor?: number | null
        }
        Update: {
          ambiente?: string
          autor_id?: string | null
          chave_acesso?: string
          cnpj?: string
          created_at?: string
          emitente?: string | null
          id?: string
          justificativa?: string | null
          mensagem?: string | null
          protocolo?: string | null
          provider_id?: string | null
          status?: string
          tenant_id?: string
          tipo_evento?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "nfe_manifestacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_pedidos: {
        Row: {
          created_at: string
          id: string
          nfe_id: string
          pedido_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nfe_id: string
          pedido_id: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          nfe_id?: string
          pedido_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nfe_pedidos_nfe_id_fkey"
            columns: ["nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfe_pedidos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      obras: {
        Row: {
          ativo: boolean
          bairro: string | null
          cep: string | null
          cidade: string | null
          cliente_id: string
          created_at: string
          data_inicio: string | null
          endereco: string | null
          estado: string | null
          id: string
          nome: string
          numero: string | null
          observacoes: string | null
          previsao_termino: string | null
          responsavel: string | null
          situacao: Database["public"]["Enums"]["obra_situacao"]
          telefone: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cliente_id: string
          created_at?: string
          data_inicio?: string | null
          endereco?: string | null
          estado?: string | null
          id?: string
          nome: string
          numero?: string | null
          observacoes?: string | null
          previsao_termino?: string | null
          responsavel?: string | null
          situacao?: Database["public"]["Enums"]["obra_situacao"]
          telefone?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cliente_id?: string
          created_at?: string
          data_inicio?: string | null
          endereco?: string | null
          estado?: string | null
          id?: string
          nome?: string
          numero?: string | null
          observacoes?: string | null
          previsao_termino?: string | null
          responsavel?: string | null
          situacao?: Database["public"]["Enums"]["obra_situacao"]
          telefone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "obras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_itens: {
        Row: {
          created_at: string
          desconto: number
          id: string
          observacao: string | null
          orcamento_id: string
          preco_unitario: number
          produto_id: string
          quantidade: number
          tenant_id: string
          total: number
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desconto?: number
          id?: string
          observacao?: string | null
          orcamento_id: string
          preco_unitario?: number
          produto_id: string
          quantidade: number
          tenant_id: string
          total?: number
          unidade?: string | null
        }
        Update: {
          created_at?: string
          desconto?: number
          id?: string
          observacao?: string | null
          orcamento_id?: string
          preco_unitario?: number
          produto_id?: string
          quantidade?: number
          tenant_id?: string
          total?: number
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          cliente_id: string
          condicao_pagamento: string | null
          created_at: string
          deleted_at: string | null
          desconto: number
          empresa_id: string | null
          filial_id: string | null
          frete: number
          id: string
          motivo_rejeicao: string | null
          numero: number | null
          obra_id: string | null
          observacoes: string | null
          prazo_entrega: string | null
          profissional_id: string | null
          situacao: Database["public"]["Enums"]["orcamento_situacao"]
          subtotal: number
          tenant_id: string
          total: number
          updated_at: string
          validade: string | null
          vendedor_id: string | null
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cliente_id: string
          condicao_pagamento?: string | null
          created_at?: string
          deleted_at?: string | null
          desconto?: number
          empresa_id?: string | null
          filial_id?: string | null
          frete?: number
          id?: string
          motivo_rejeicao?: string | null
          numero?: number | null
          obra_id?: string | null
          observacoes?: string | null
          prazo_entrega?: string | null
          profissional_id?: string | null
          situacao?: Database["public"]["Enums"]["orcamento_situacao"]
          subtotal?: number
          tenant_id: string
          total?: number
          updated_at?: string
          validade?: string | null
          vendedor_id?: string | null
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cliente_id?: string
          condicao_pagamento?: string | null
          created_at?: string
          deleted_at?: string | null
          desconto?: number
          empresa_id?: string | null
          filial_id?: string | null
          frete?: number
          id?: string
          motivo_rejeicao?: string | null
          numero?: number | null
          obra_id?: string | null
          observacoes?: string | null
          prazo_entrega?: string | null
          profissional_id?: string | null
          situacao?: Database["public"]["Enums"]["orcamento_situacao"]
          subtotal?: number
          tenant_id?: string
          total?: number
          updated_at?: string
          validade?: string | null
          vendedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orcamentos_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      os_itens: {
        Row: {
          baixa_deposito_id: string | null
          baixa_produto_id: string | null
          baixa_quantidade: number | null
          created_at: string
          descricao: string
          id: string
          os_id: string
          preco_unitario: number
          produto_id: string | null
          quantidade: number
          tenant_id: string
          tipo: string
          total: number
        }
        ComputedFields: never
        Insert: {
          baixa_deposito_id?: string | null
          baixa_produto_id?: string | null
          baixa_quantidade?: number | null
          created_at?: string
          descricao: string
          id?: string
          os_id: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade?: number
          tenant_id: string
          tipo?: string
          total?: number
        }
        Update: {
          baixa_deposito_id?: string | null
          baixa_produto_id?: string | null
          baixa_quantidade?: number | null
          created_at?: string
          descricao?: string
          id?: string
          os_id?: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade?: number
          tenant_id?: string
          tipo?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "os_itens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      os_ordens: {
        Row: {
          abertura: string
          acessorios: string | null
          cliente_id: string | null
          controla_estoque: boolean
          created_at: string
          defeito_relatado: string | null
          deposito_id: string | null
          desconto: number
          diagnostico: string | null
          empresa_id: string | null
          entregue_em: string | null
          equipamento: string
          filial_id: string | null
          garantia_dias: number
          horas_trabalhadas: number
          id: string
          laudo: string | null
          marca: string | null
          modelo: string | null
          numero: number
          numero_serie: string | null
          observacoes: string | null
          pet_id: string | null
          pet_profissional_id: string | null
          pet_resumo: Json | null
          previsao: string | null
          prioridade: string
          situacao: Database["public"]["Enums"]["os_situacao"]
          tecnico_id: string | null
          tecnico_nome: string | null
          tenant_id: string
          updated_at: string
          valor_pecas: number
          valor_servicos: number
          valor_total: number
          venda_id: string | null
        }
        ComputedFields: never
        Insert: {
          abertura?: string
          acessorios?: string | null
          cliente_id?: string | null
          controla_estoque?: boolean
          created_at?: string
          defeito_relatado?: string | null
          deposito_id?: string | null
          desconto?: number
          diagnostico?: string | null
          empresa_id?: string | null
          entregue_em?: string | null
          equipamento: string
          filial_id?: string | null
          garantia_dias?: number
          horas_trabalhadas?: number
          id?: string
          laudo?: string | null
          marca?: string | null
          modelo?: string | null
          numero?: number
          numero_serie?: string | null
          observacoes?: string | null
          pet_id?: string | null
          pet_profissional_id?: string | null
          pet_resumo?: Json | null
          previsao?: string | null
          prioridade?: string
          situacao?: Database["public"]["Enums"]["os_situacao"]
          tecnico_id?: string | null
          tecnico_nome?: string | null
          tenant_id: string
          updated_at?: string
          valor_pecas?: number
          valor_servicos?: number
          valor_total?: number
          venda_id?: string | null
        }
        Update: {
          abertura?: string
          acessorios?: string | null
          cliente_id?: string | null
          controla_estoque?: boolean
          created_at?: string
          defeito_relatado?: string | null
          deposito_id?: string | null
          desconto?: number
          diagnostico?: string | null
          empresa_id?: string | null
          entregue_em?: string | null
          equipamento?: string
          filial_id?: string | null
          garantia_dias?: number
          horas_trabalhadas?: number
          id?: string
          laudo?: string | null
          marca?: string | null
          modelo?: string | null
          numero?: number
          numero_serie?: string | null
          observacoes?: string | null
          pet_id?: string | null
          pet_profissional_id?: string | null
          pet_resumo?: Json | null
          previsao?: string | null
          prioridade?: string
          situacao?: Database["public"]["Enums"]["os_situacao"]
          tecnico_id?: string | null
          tecnico_nome?: string | null
          tenant_id?: string
          updated_at?: string
          valor_pecas?: number
          valor_servicos?: number
          valor_total?: number
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "os_ordens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_ordens_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_ordens_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_ordens_pet_profissional_id_fkey"
            columns: ["pet_profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_ordens_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_historico: {
        Row: {
          created_at: string
          id: string
          observacao: string | null
          pedido_id: string
          situacao_anterior:
            | Database["public"]["Enums"]["pedido_situacao"]
            | null
          situacao_nova: Database["public"]["Enums"]["pedido_situacao"]
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          observacao?: string | null
          pedido_id: string
          situacao_anterior?:
            | Database["public"]["Enums"]["pedido_situacao"]
            | null
          situacao_nova: Database["public"]["Enums"]["pedido_situacao"]
          tenant_id: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          observacao?: string | null
          pedido_id?: string
          situacao_anterior?:
            | Database["public"]["Enums"]["pedido_situacao"]
            | null
          situacao_nova?: Database["public"]["Enums"]["pedido_situacao"]
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedido_historico_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_historico_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_itens: {
        Row: {
          created_at: string
          custo_unitario: number
          desconto: number
          divergencia: string | null
          id: string
          lote_id: string | null
          observacao: string | null
          pedido_id: string
          preco_unitario: number
          produto_id: string
          quantidade: number
          quantidade_conferida: number
          quantidade_entregue: number
          quantidade_separada: number
          tenant_id: string
          total: number
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_unitario?: number
          desconto?: number
          divergencia?: string | null
          id?: string
          lote_id?: string | null
          observacao?: string | null
          pedido_id: string
          preco_unitario?: number
          produto_id: string
          quantidade: number
          quantidade_conferida?: number
          quantidade_entregue?: number
          quantidade_separada?: number
          tenant_id: string
          total?: number
          unidade?: string | null
        }
        Update: {
          created_at?: string
          custo_unitario?: number
          desconto?: number
          divergencia?: string | null
          id?: string
          lote_id?: string | null
          observacao?: string | null
          pedido_id?: string
          preco_unitario?: number
          produto_id?: string
          quantidade?: number
          quantidade_conferida?: number
          quantidade_entregue?: number
          quantidade_separada?: number
          tenant_id?: string
          total?: number
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedido_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "estoque_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_ocorrencias: {
        Row: {
          created_at: string
          etapa: string
          id: string
          observacao: string | null
          pedido_id: string
          pedido_item_id: string
          produto_substituto_id: string | null
          quantidade: number
          tenant_id: string
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          etapa?: string
          id?: string
          observacao?: string | null
          pedido_id: string
          pedido_item_id: string
          produto_substituto_id?: string | null
          quantidade: number
          tenant_id: string
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          etapa?: string
          id?: string
          observacao?: string | null
          pedido_id?: string
          pedido_item_id?: string
          produto_substituto_id?: string | null
          quantidade?: number
          tenant_id?: string
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedido_ocorrencias_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_ocorrencias_pedido_item_id_fkey"
            columns: ["pedido_item_id"]
            isOneToOne: false
            referencedRelation: "pedido_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_ocorrencias_produto_substituto_id_fkey"
            columns: ["produto_substituto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_ocorrencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_orcamentos: {
        Row: {
          created_at: string
          id: string
          orcamento_id: string
          pedido_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          orcamento_id: string
          pedido_id: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          orcamento_id?: string
          pedido_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedido_orcamentos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_orcamentos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_personalizacao: {
        Row: {
          arte_aprovada_em: string | null
          arte_aprovada_por: string | null
          arte_descricao: string | null
          arte_link: string | null
          arte_situacao: string
          created_at: string
          etapa: string
          etapas_datas: NonNullable<Json>
          grade: NonNullable<Json>
          grade_baixada: boolean
          id: string
          observacoes: string | null
          pedido_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arte_aprovada_em?: string | null
          arte_aprovada_por?: string | null
          arte_descricao?: string | null
          arte_link?: string | null
          arte_situacao?: string
          created_at?: string
          etapa?: string
          etapas_datas?: NonNullable<Json>
          grade?: NonNullable<Json>
          grade_baixada?: boolean
          id?: string
          observacoes?: string | null
          pedido_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          arte_aprovada_em?: string | null
          arte_aprovada_por?: string | null
          arte_descricao?: string | null
          arte_link?: string | null
          arte_situacao?: string
          created_at?: string
          etapa?: string
          etapas_datas?: NonNullable<Json>
          grade?: NonNullable<Json>
          grade_baixada?: boolean
          id?: string
          observacoes?: string | null
          pedido_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedido_personalizacao_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: true
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos: {
        Row: {
          autorizado_por: string | null
          caixa_id: string | null
          cancelado_por: string | null
          chave_idempotencia: string | null
          cliente_id: string
          condicao_pagamento: string | null
          created_at: string
          deposito_id: string
          desconto: number
          empresa_id: string | null
          entrega_bairro: string | null
          entrega_cep: string | null
          entrega_cidade: string | null
          entrega_endereco: string | null
          entrega_estado: string | null
          entrega_numero: string | null
          estoque_reservado: boolean
          filial_id: string | null
          forma_pagamento: string | null
          frete: number
          id: string
          motivo_cancelamento: string | null
          numero: number | null
          obra_id: string | null
          observacoes: string | null
          orcamento_id: string | null
          origem: string
          previsao_entrega: string | null
          profissional_id: string | null
          situacao: Database["public"]["Enums"]["pedido_situacao"]
          subtotal: number
          tef_autorizacao: string | null
          tef_bandeira: string | null
          tef_credenciadora: string | null
          tef_nsu: string | null
          tenant_id: string
          total: number
          updated_at: string
          vendedor_id: string | null
        }
        ComputedFields: never
        Insert: {
          autorizado_por?: string | null
          caixa_id?: string | null
          cancelado_por?: string | null
          chave_idempotencia?: string | null
          cliente_id: string
          condicao_pagamento?: string | null
          created_at?: string
          deposito_id: string
          desconto?: number
          empresa_id?: string | null
          entrega_bairro?: string | null
          entrega_cep?: string | null
          entrega_cidade?: string | null
          entrega_endereco?: string | null
          entrega_estado?: string | null
          entrega_numero?: string | null
          estoque_reservado?: boolean
          filial_id?: string | null
          forma_pagamento?: string | null
          frete?: number
          id?: string
          motivo_cancelamento?: string | null
          numero?: number | null
          obra_id?: string | null
          observacoes?: string | null
          orcamento_id?: string | null
          origem?: string
          previsao_entrega?: string | null
          profissional_id?: string | null
          situacao?: Database["public"]["Enums"]["pedido_situacao"]
          subtotal?: number
          tef_autorizacao?: string | null
          tef_bandeira?: string | null
          tef_credenciadora?: string | null
          tef_nsu?: string | null
          tenant_id: string
          total?: number
          updated_at?: string
          vendedor_id?: string | null
        }
        Update: {
          autorizado_por?: string | null
          caixa_id?: string | null
          cancelado_por?: string | null
          chave_idempotencia?: string | null
          cliente_id?: string
          condicao_pagamento?: string | null
          created_at?: string
          deposito_id?: string
          desconto?: number
          empresa_id?: string | null
          entrega_bairro?: string | null
          entrega_cep?: string | null
          entrega_cidade?: string | null
          entrega_endereco?: string | null
          entrega_estado?: string | null
          entrega_numero?: string | null
          estoque_reservado?: boolean
          filial_id?: string | null
          forma_pagamento?: string | null
          frete?: number
          id?: string
          motivo_cancelamento?: string | null
          numero?: number | null
          obra_id?: string | null
          observacoes?: string | null
          orcamento_id?: string | null
          origem?: string
          previsao_entrega?: string | null
          profissional_id?: string | null
          situacao?: Database["public"]["Enums"]["pedido_situacao"]
          subtotal?: number
          tef_autorizacao?: string | null
          tef_bandeira?: string | null
          tef_credenciadora?: string | null
          tef_nsu?: string | null
          tenant_id?: string
          total?: number
          updated_at?: string
          vendedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_caixa_id_fkey"
            columns: ["caixa_id"]
            isOneToOne: false
            referencedRelation: "caixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_agendamento_itens: {
        Row: {
          agendamento_id: string
          created_at: string
          duracao_min: number
          id: string
          preco_aplicado: number
          preco_avulso: boolean
          servico_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          created_at?: string
          duracao_min: number
          id?: string
          preco_aplicado: number
          preco_avulso?: boolean
          servico_id: string
          tenant_id?: string
        }
        Update: {
          agendamento_id?: string
          created_at?: string
          duracao_min?: number
          id?: string
          preco_aplicado?: number
          preco_avulso?: boolean
          servico_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_agendamento_itens_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "pet_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_agendamento_itens_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "pet_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_agendamento_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_agendamentos: {
        Row: {
          cliente_id: string
          created_at: string
          criado_por: string | null
          filial_id: string | null
          fim: string
          id: string
          inicio: string
          lembrete_minutos: number | null
          motivo: string | null
          observacoes: string | null
          pet_id: string
          profissional_id: string
          situacao: string
          taxi_dog: boolean
          tenant_id: string
          updated_at: string
          venda_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          criado_por?: string | null
          filial_id?: string | null
          fim: string
          id?: string
          inicio: string
          lembrete_minutos?: number | null
          motivo?: string | null
          observacoes?: string | null
          pet_id: string
          profissional_id: string
          situacao?: string
          taxi_dog?: boolean
          tenant_id?: string
          updated_at?: string
          venda_id?: string | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          criado_por?: string | null
          filial_id?: string | null
          fim?: string
          id?: string
          inicio?: string
          lembrete_minutos?: number | null
          motivo?: string | null
          observacoes?: string | null
          pet_id?: string
          profissional_id?: string
          situacao?: string
          taxi_dog?: boolean
          tenant_id?: string
          updated_at?: string
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_agendamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_agendamentos_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_agendamentos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_agendamentos_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_agendamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_agendamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_atendimento_adendos: {
        Row: {
          anterior: Json | null
          atendimento_id: string
          correcao: Json | null
          created_at: string
          crmv: string
          crmv_uf: string
          data_consulta: string | null
          id: string
          revisoes: NonNullable<Json>
          tenant_id: string
          texto: string
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          anterior?: Json | null
          atendimento_id: string
          correcao?: Json | null
          created_at?: string
          crmv: string
          crmv_uf: string
          data_consulta?: string | null
          id?: string
          revisoes?: NonNullable<Json>
          tenant_id?: string
          texto: string
          veterinario_id: string
        }
        Update: {
          anterior?: Json | null
          atendimento_id?: string
          correcao?: Json | null
          created_at?: string
          crmv?: string
          crmv_uf?: string
          data_consulta?: string | null
          id?: string
          revisoes?: NonNullable<Json>
          tenant_id?: string
          texto?: string
          veterinario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_atendimento_adendos_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "pet_atendimentos_clinicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_atendimento_adendos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_atendimento_adendos_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_atendimentos_clinicos: {
        Row: {
          aberto_em: string
          agendamento_id: string
          anamnese: string | null
          cliente_id: string
          conduta: string | null
          created_at: string
          crmv: string
          crmv_uf: string
          data_atendimento: string | null
          data_consulta_editada: string | null
          diagnostico: string | null
          exame_fisico: string | null
          fechado_em: string | null
          freq_cardiaca: number | null
          freq_respiratoria: number | null
          id: string
          observacoes: string | null
          peso_kg: number | null
          pet_id: string
          queixa: string | null
          retorno_em: string | null
          situacao: string
          temperatura_c: number | null
          tenant_id: string
          updated_at: string
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          aberto_em?: string
          agendamento_id: string
          anamnese?: string | null
          cliente_id: string
          conduta?: string | null
          created_at?: string
          crmv: string
          crmv_uf: string
          data_atendimento?: string | null
          data_consulta_editada?: string | null
          diagnostico?: string | null
          exame_fisico?: string | null
          fechado_em?: string | null
          freq_cardiaca?: number | null
          freq_respiratoria?: number | null
          id?: string
          observacoes?: string | null
          peso_kg?: number | null
          pet_id: string
          queixa?: string | null
          retorno_em?: string | null
          situacao?: string
          temperatura_c?: number | null
          tenant_id?: string
          updated_at?: string
          veterinario_id: string
        }
        Update: {
          aberto_em?: string
          agendamento_id?: string
          anamnese?: string | null
          cliente_id?: string
          conduta?: string | null
          created_at?: string
          crmv?: string
          crmv_uf?: string
          data_atendimento?: string | null
          data_consulta_editada?: string | null
          diagnostico?: string | null
          exame_fisico?: string | null
          fechado_em?: string | null
          freq_cardiaca?: number | null
          freq_respiratoria?: number | null
          id?: string
          observacoes?: string | null
          peso_kg?: number | null
          pet_id?: string
          queixa?: string | null
          retorno_em?: string | null
          situacao?: string
          temperatura_c?: number | null
          tenant_id?: string
          updated_at?: string
          veterinario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_atendimentos_clinicos_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: true
            referencedRelation: "pet_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_atendimentos_clinicos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_atendimentos_clinicos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_atendimentos_clinicos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_atendimentos_clinicos_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_boxes: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_boxes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_campos: {
        Row: {
          ativo: boolean
          created_at: string
          entidade: string
          id: string
          nome: string
          obrigatorio: boolean
          opcoes: NonNullable<Json>
          ordem: number
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          entidade: string
          id?: string
          nome: string
          obrigatorio?: boolean
          opcoes?: NonNullable<Json>
          ordem?: number
          tenant_id?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          entidade?: string
          id?: string
          nome?: string
          obrigatorio?: boolean
          opcoes?: NonNullable<Json>
          ordem?: number
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_campos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_campos_valores: {
        Row: {
          campo_id: string
          registro_id: string
          tenant_id: string
          updated_at: string
          valor: string
        }
        ComputedFields: never
        Insert: {
          campo_id: string
          registro_id: string
          tenant_id?: string
          updated_at?: string
          valor: string
        }
        Update: {
          campo_id?: string
          registro_id?: string
          tenant_id?: string
          updated_at?: string
          valor?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_campos_valores_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "pet_campos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_campos_valores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_comissoes: {
        Row: {
          agendamento_id: string
          aprovada_em: string | null
          aprovada_por: string | null
          base: number
          created_at: string
          forma_pagamento: string | null
          id: string
          pago_em: string | null
          pago_por: string | null
          pedido_id: string | null
          percentual: number
          profissional_id: string
          situacao: string
          tenant_id: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          aprovada_em?: string | null
          aprovada_por?: string | null
          base: number
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          pago_em?: string | null
          pago_por?: string | null
          pedido_id?: string | null
          percentual: number
          profissional_id: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor: number
        }
        Update: {
          agendamento_id?: string
          aprovada_em?: string | null
          aprovada_por?: string | null
          base?: number
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          pago_em?: string | null
          pago_por?: string | null
          pedido_id?: string | null
          percentual?: number
          profissional_id?: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pet_comissoes_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: true
            referencedRelation: "pet_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_comissoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_comissoes_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_comissoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_contatos: {
        Row: {
          canal: string
          contatado_em: string
          contatado_por: string | null
          id: string
          observacao: string | null
          pet_id: string
          referencia: string
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          canal?: string
          contatado_em?: string
          contatado_por?: string | null
          id?: string
          observacao?: string | null
          pet_id: string
          referencia: string
          tenant_id?: string
          tipo: string
        }
        Update: {
          canal?: string
          contatado_em?: string
          contatado_por?: string | null
          id?: string
          observacao?: string | null
          pet_id?: string
          referencia?: string
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_contatos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_contatos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_documento_assinatura_conferencias: {
        Row: {
          caminho: string
          conferido_por: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          caminho: string
          conferido_por: string
          created_at?: string
        }
        Update: {
          caminho?: string
          conferido_por?: string
          created_at?: string
        }
        Relationships: []
      }
      pet_documento_assinaturas: {
        Row: {
          caminho: string
          created_at: string
          documento_id: string
          enviado_por: string
          id: string
          nome_arquivo: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          caminho: string
          created_at?: string
          documento_id: string
          enviado_por: string
          id?: string
          nome_arquivo: string
          tenant_id: string
        }
        Update: {
          caminho?: string
          created_at?: string
          documento_id?: string
          enviado_por?: string
          id?: string
          nome_arquivo?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_documento_assinaturas_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: true
            referencedRelation: "pet_documentos"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_documento_modelos: {
        Row: {
          corpo: string
          created_at: string
          id: string
          tenant_id: string
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          corpo: string
          created_at?: string
          id?: string
          tenant_id?: string
          tipo: string
          titulo: string
        }
        Update: {
          corpo?: string
          created_at?: string
          id?: string
          tenant_id?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_documento_modelos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_documentos: {
        Row: {
          ano: number
          atendimento_id: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cliente_id: string
          controlado: boolean
          corpo: string | null
          created_at: string
          crmv: string
          crmv_uf: string
          emitido_em: string
          id: string
          identificacao_emissao: Json | null
          itens: NonNullable<Json>
          modalidade_receita: string
          numero: number
          numero_notificacao: string | null
          orgao_notificacao: string | null
          pet_id: string
          prescritor_identificacao: Json | null
          registro_mapa: string | null
          situacao: string
          tenant_id: string
          tipo: string
          titulo: string
          tutor_identificacao: Json | null
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          atendimento_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cliente_id: string
          controlado?: boolean
          corpo?: string | null
          created_at?: string
          crmv: string
          crmv_uf: string
          emitido_em?: string
          id?: string
          identificacao_emissao?: Json | null
          itens?: NonNullable<Json>
          modalidade_receita?: string
          numero: number
          numero_notificacao?: string | null
          orgao_notificacao?: string | null
          pet_id: string
          prescritor_identificacao?: Json | null
          registro_mapa?: string | null
          situacao?: string
          tenant_id?: string
          tipo: string
          titulo: string
          tutor_identificacao?: Json | null
          veterinario_id: string
        }
        Update: {
          ano?: number
          atendimento_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cliente_id?: string
          controlado?: boolean
          corpo?: string | null
          created_at?: string
          crmv?: string
          crmv_uf?: string
          emitido_em?: string
          id?: string
          identificacao_emissao?: Json | null
          itens?: NonNullable<Json>
          modalidade_receita?: string
          numero?: number
          numero_notificacao?: string | null
          orgao_notificacao?: string | null
          pet_id?: string
          prescritor_identificacao?: Json | null
          registro_mapa?: string | null
          situacao?: string
          tenant_id?: string
          tipo?: string
          titulo?: string
          tutor_identificacao?: Json | null
          veterinario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_documentos_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "pet_atendimentos_clinicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_documentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_documentos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_documentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_documentos_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exame_adendos: {
        Row: {
          created_at: string
          crmv: string
          crmv_uf: string
          exame_id: string
          id: string
          revisoes: NonNullable<Json>
          tenant_id: string
          texto: string
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crmv: string
          crmv_uf: string
          exame_id: string
          id?: string
          revisoes?: NonNullable<Json>
          tenant_id?: string
          texto: string
          veterinario_id: string
        }
        Update: {
          created_at?: string
          crmv?: string
          crmv_uf?: string
          exame_id?: string
          id?: string
          revisoes?: NonNullable<Json>
          tenant_id?: string
          texto?: string
          veterinario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_exame_adendos_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "pet_exames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_adendos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_adendos_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exame_agenda: {
        Row: {
          agendado_para: string
          created_at: string
          criado_por: string | null
          exame: string
          id: string
          observacao: string | null
          pet_id: string
          situacao: string
          tenant_id: string
          updated_at: string
          veterinario_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendado_para: string
          created_at?: string
          criado_por?: string | null
          exame: string
          id?: string
          observacao?: string | null
          pet_id: string
          situacao?: string
          tenant_id: string
          updated_at?: string
          veterinario_id?: string | null
        }
        Update: {
          agendado_para?: string
          created_at?: string
          criado_por?: string | null
          exame?: string
          id?: string
          observacao?: string | null
          pet_id?: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          veterinario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_exame_agenda_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_agenda_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_agenda_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exame_anexos: {
        Row: {
          atendimento_id: string | null
          caminho: string
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          categoria: string
          confirmado_em: string | null
          created_at: string
          crmv: string
          crmv_uf: string
          descricao: string
          enviado_por: string
          exame_id: string | null
          id: string
          mime: string
          nome_arquivo: string
          pet_id: string
          situacao: string
          tamanho: number
          tenant_id: string
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          atendimento_id?: string | null
          caminho: string
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          categoria: string
          confirmado_em?: string | null
          created_at?: string
          crmv: string
          crmv_uf: string
          descricao: string
          enviado_por?: string
          exame_id?: string | null
          id?: string
          mime: string
          nome_arquivo: string
          pet_id: string
          situacao?: string
          tamanho: number
          tenant_id?: string
          veterinario_id: string
        }
        Update: {
          atendimento_id?: string | null
          caminho?: string
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          categoria?: string
          confirmado_em?: string | null
          created_at?: string
          crmv?: string
          crmv_uf?: string
          descricao?: string
          enviado_por?: string
          exame_id?: string | null
          id?: string
          mime?: string
          nome_arquivo?: string
          pet_id?: string
          situacao?: string
          tamanho?: number
          tenant_id?: string
          veterinario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_exame_anexos_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "pet_atendimentos_clinicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_anexos_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "pet_exames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_anexos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_anexos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_anexos_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exame_campos: {
        Row: {
          ativo: boolean
          casas: number | null
          created_at: string
          forma: string
          grupo: string | null
          id: string
          modelo_id: string
          nome: string
          observacao: string | null
          opcoes: Json | null
          ordem: number
          pct_campo_id: string | null
          tenant_id: string
          total_campo_id: string | null
          unidade: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          casas?: number | null
          created_at?: string
          forma: string
          grupo?: string | null
          id?: string
          modelo_id: string
          nome: string
          observacao?: string | null
          opcoes?: Json | null
          ordem: number
          pct_campo_id?: string | null
          tenant_id?: string
          total_campo_id?: string | null
          unidade?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          casas?: number | null
          created_at?: string
          forma?: string
          grupo?: string | null
          id?: string
          modelo_id?: string
          nome?: string
          observacao?: string | null
          opcoes?: Json | null
          ordem?: number
          pct_campo_id?: string | null
          tenant_id?: string
          total_campo_id?: string | null
          unidade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_exame_campos_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_campos_pct_campo_id_fkey"
            columns: ["pct_campo_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_campos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_campos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_campos_total_campo_id_fkey"
            columns: ["total_campo_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_campos"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exame_modelos: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          material: string | null
          nome: string
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          material?: string | null
          nome: string
          tenant_id?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          material?: string | null
          nome?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_exame_modelos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exame_referencias: {
        Row: {
          campo_id: string
          created_at: string
          especie: string
          id: string
          maximo: number | null
          minimo: number | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campo_id: string
          created_at?: string
          especie: string
          id?: string
          maximo?: number | null
          minimo?: number | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          campo_id?: string
          created_at?: string
          especie?: string
          id?: string
          maximo?: number | null
          minimo?: number | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_exame_referencias_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_campos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_referencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exame_resultados: {
        Row: {
          campo_id: string | null
          casas: number | null
          exame_id: string
          faixa_max: number | null
          faixa_min: number | null
          forma: string
          grupo: string | null
          id: string
          nome: string
          nota: string | null
          opcoes: Json | null
          ordem: number
          pct_id: string | null
          tenant_id: string
          total_id: string | null
          unidade: string | null
          valor_num: number | null
          valor_texto: string | null
        }
        ComputedFields: never
        Insert: {
          campo_id?: string | null
          casas?: number | null
          exame_id: string
          faixa_max?: number | null
          faixa_min?: number | null
          forma: string
          grupo?: string | null
          id?: string
          nome: string
          nota?: string | null
          opcoes?: Json | null
          ordem: number
          pct_id?: string | null
          tenant_id?: string
          total_id?: string | null
          unidade?: string | null
          valor_num?: number | null
          valor_texto?: string | null
        }
        Update: {
          campo_id?: string | null
          casas?: number | null
          exame_id?: string
          faixa_max?: number | null
          faixa_min?: number | null
          forma?: string
          grupo?: string | null
          id?: string
          nome?: string
          nota?: string | null
          opcoes?: Json | null
          ordem?: number
          pct_id?: string | null
          tenant_id?: string
          total_id?: string | null
          unidade?: string | null
          valor_num?: number | null
          valor_texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_exame_resultados_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_campos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_resultados_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "pet_exames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_resultados_pct_id_fkey"
            columns: ["pct_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_resultados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_resultados_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exame_resultados_total_id_fkey"
            columns: ["total_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_resultados"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_exames: {
        Row: {
          aberto_em: string
          atendimento_id: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          created_at: string
          crmv: string
          crmv_uf: string
          data_coleta: string
          data_emissao: string | null
          fechado_em: string | null
          id: string
          laboratorio: string | null
          material: string | null
          modelo_id: string
          nome: string
          observacoes: string | null
          pet_id: string
          situacao: string
          tenant_id: string
          tipo: string
          updated_at: string
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          aberto_em?: string
          atendimento_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          created_at?: string
          crmv: string
          crmv_uf: string
          data_coleta: string
          data_emissao?: string | null
          fechado_em?: string | null
          id?: string
          laboratorio?: string | null
          material?: string | null
          modelo_id: string
          nome: string
          observacoes?: string | null
          pet_id: string
          situacao?: string
          tenant_id?: string
          tipo: string
          updated_at?: string
          veterinario_id: string
        }
        Update: {
          aberto_em?: string
          atendimento_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          created_at?: string
          crmv?: string
          crmv_uf?: string
          data_coleta?: string
          data_emissao?: string | null
          fechado_em?: string | null
          id?: string
          laboratorio?: string | null
          material?: string | null
          modelo_id?: string
          nome?: string
          observacoes?: string | null
          pet_id?: string
          situacao?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
          veterinario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_exames_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "pet_atendimentos_clinicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exames_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "pet_exame_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exames_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exames_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_exames_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_cobrancas: {
        Row: {
          created_at: string
          criado_por: string | null
          devolvido: NonNullable<Json>
          id: string
          internacao_id: string
          pedido_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          devolvido?: NonNullable<Json>
          id?: string
          internacao_id: string
          pedido_id: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          devolvido?: NonNullable<Json>
          id?: string
          internacao_id?: string
          pedido_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_cobrancas_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: true
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_cobrancas_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: true
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_cobrancas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_execucoes: {
        Row: {
          executado_em: string | null
          executado_por: string | null
          id: string
          internacao_id: string
          observacao: string | null
          prescricao_id: string
          previsto_em: string
          situacao: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          executado_em?: string | null
          executado_por?: string | null
          id?: string
          internacao_id: string
          observacao?: string | null
          prescricao_id: string
          previsto_em: string
          situacao?: string
          tenant_id?: string
        }
        Update: {
          executado_em?: string | null
          executado_por?: string | null
          id?: string
          internacao_id?: string
          observacao?: string | null
          prescricao_id?: string
          previsto_em?: string
          situacao?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_execucoes_executado_por_fkey"
            columns: ["executado_por"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_execucoes_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_execucoes_prescricao_id_fkey"
            columns: ["prescricao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacao_prescricoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_execucoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_itens: {
        Row: {
          baixa_deposito_id: string | null
          baixa_quantidade: number | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          created_at: string
          descricao: string
          id: string
          internacao_id: string
          lancado_por: string
          preco_unitario: number
          produto_id: string | null
          quantidade: number
          tenant_id: string
          tipo: string
          total: number
        }
        ComputedFields: never
        Insert: {
          baixa_deposito_id?: string | null
          baixa_quantidade?: number | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          created_at?: string
          descricao: string
          id?: string
          internacao_id: string
          lancado_por: string
          preco_unitario: number
          produto_id?: string | null
          quantidade: number
          tenant_id?: string
          tipo: string
          total: number
        }
        Update: {
          baixa_deposito_id?: string | null
          baixa_quantidade?: number | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          created_at?: string
          descricao?: string
          id?: string
          internacao_id?: string
          lancado_por?: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade?: number
          tenant_id?: string
          tipo?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_itens_baixa_deposito_id_fkey"
            columns: ["baixa_deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_itens_cancelado_por_fkey"
            columns: ["cancelado_por"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_itens_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_itens_lancado_por_fkey"
            columns: ["lancado_por"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_ocorrencias: {
        Row: {
          created_at: string
          id: string
          internacao_id: string
          profissional_id: string
          tenant_id: string
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          internacao_id: string
          profissional_id: string
          tenant_id?: string
          texto: string
          tipo: string
        }
        Update: {
          created_at?: string
          id?: string
          internacao_id?: string
          profissional_id?: string
          tenant_id?: string
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_ocorrencias_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_ocorrencias_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_ocorrencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_pendencia_baixas: {
        Row: {
          created_at: string
          id: string
          observacao: string | null
          pendencia_id: string
          profissional_id: string
          situacao: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          observacao?: string | null
          pendencia_id: string
          profissional_id: string
          situacao: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          observacao?: string | null
          pendencia_id?: string
          profissional_id?: string
          situacao?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_pendencia_baixas_pendencia_id_fkey"
            columns: ["pendencia_id"]
            isOneToOne: true
            referencedRelation: "pet_internacao_pendencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_pendencia_baixas_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_pendencia_baixas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_pendencias: {
        Row: {
          created_at: string
          id: string
          internacao_id: string
          ordem: number
          tenant_id: string
          texto: string
          turno_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          internacao_id: string
          ordem?: number
          tenant_id?: string
          texto: string
          turno_id: string
        }
        Update: {
          created_at?: string
          id?: string
          internacao_id?: string
          ordem?: number
          tenant_id?: string
          texto?: string
          turno_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_pendencias_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_pendencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_pendencias_turno_id_fkey"
            columns: ["turno_id"]
            isOneToOne: false
            referencedRelation: "pet_internacao_turnos"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_prescricoes: {
        Row: {
          created_at: string
          crmv: string
          crmv_uf: string
          dias: number | null
          dose: string
          frequencia_horas: number | null
          id: string
          inicio: string
          internacao_id: string
          medicamento: string
          observacao: string | null
          situacao: string
          suspensa_em: string | null
          suspensa_motivo: string | null
          suspensa_por: string | null
          tenant_id: string
          veterinario_id: string
          via: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crmv: string
          crmv_uf: string
          dias?: number | null
          dose: string
          frequencia_horas?: number | null
          id?: string
          inicio: string
          internacao_id: string
          medicamento: string
          observacao?: string | null
          situacao?: string
          suspensa_em?: string | null
          suspensa_motivo?: string | null
          suspensa_por?: string | null
          tenant_id?: string
          veterinario_id: string
          via?: string | null
        }
        Update: {
          created_at?: string
          crmv?: string
          crmv_uf?: string
          dias?: number | null
          dose?: string
          frequencia_horas?: number | null
          id?: string
          inicio?: string
          internacao_id?: string
          medicamento?: string
          observacao?: string | null
          situacao?: string
          suspensa_em?: string | null
          suspensa_motivo?: string | null
          suspensa_por?: string | null
          tenant_id?: string
          veterinario_id?: string
          via?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_prescricoes_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_prescricoes_suspensa_por_fkey"
            columns: ["suspensa_por"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_prescricoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_prescricoes_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_relatos: {
        Row: {
          created_at: string
          crmv: string
          crmv_uf: string
          id: string
          internacao_id: string
          tenant_id: string
          texto: string
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crmv: string
          crmv_uf: string
          id?: string
          internacao_id: string
          tenant_id?: string
          texto: string
          veterinario_id: string
        }
        Update: {
          created_at?: string
          crmv?: string
          crmv_uf?: string
          id?: string
          internacao_id?: string
          tenant_id?: string
          texto?: string
          veterinario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_relatos_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_relatos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_relatos_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_sinais: {
        Row: {
          anulado: boolean
          chave: string | null
          corrige_id: string | null
          id: string
          internacao_id: string
          medido_em: string
          motivo_correcao: string | null
          observacao: string | null
          parametro_id: string
          parametro_nome: string
          profissional_id: string
          registrado_em: string
          tenant_id: string
          unidade: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          anulado?: boolean
          chave?: string | null
          corrige_id?: string | null
          id?: string
          internacao_id: string
          medido_em: string
          motivo_correcao?: string | null
          observacao?: string | null
          parametro_id: string
          parametro_nome: string
          profissional_id: string
          registrado_em?: string
          tenant_id?: string
          unidade: string
          valor?: number | null
        }
        Update: {
          anulado?: boolean
          chave?: string | null
          corrige_id?: string | null
          id?: string
          internacao_id?: string
          medido_em?: string
          motivo_correcao?: string | null
          observacao?: string | null
          parametro_id?: string
          parametro_nome?: string
          profissional_id?: string
          registrado_em?: string
          tenant_id?: string
          unidade?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_sinais_corrige_id_fkey"
            columns: ["corrige_id"]
            isOneToOne: false
            referencedRelation: "pet_internacao_sinais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_sinais_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_sinais_parametro_id_fkey"
            columns: ["parametro_id"]
            isOneToOne: false
            referencedRelation: "pet_sinais_parametros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_sinais_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_sinais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_turno_ciencias: {
        Row: {
          created_at: string
          id: string
          profissional_id: string
          tenant_id: string
          turno_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          profissional_id: string
          tenant_id?: string
          turno_id: string
        }
        Update: {
          created_at?: string
          id?: string
          profissional_id?: string
          tenant_id?: string
          turno_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_turno_ciencias_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_turno_ciencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_turno_ciencias_turno_id_fkey"
            columns: ["turno_id"]
            isOneToOne: false
            referencedRelation: "pet_internacao_turnos"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacao_turnos: {
        Row: {
          chave: string | null
          created_at: string
          id: string
          internacao_id: string
          profissional_id: string
          resumo: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          chave?: string | null
          created_at?: string
          id?: string
          internacao_id: string
          profissional_id: string
          resumo: string
          tenant_id?: string
        }
        Update: {
          chave?: string | null
          created_at?: string
          id?: string
          internacao_id?: string
          profissional_id?: string
          resumo?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacao_turnos_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_turnos_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacao_turnos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_internacoes: {
        Row: {
          admitido_em: string
          box_id: string
          cliente_id: string
          created_at: string
          crmv: string
          crmv_uf: string
          encerrado_em: string | null
          encerrado_por: string | null
          encerramento_texto: string | null
          id: string
          motivo: string
          observacoes: string | null
          pet_id: string
          situacao: string
          tenant_id: string
          updated_at: string
          veterinario_id: string
        }
        ComputedFields: never
        Insert: {
          admitido_em?: string
          box_id: string
          cliente_id: string
          created_at?: string
          crmv: string
          crmv_uf: string
          encerrado_em?: string | null
          encerrado_por?: string | null
          encerramento_texto?: string | null
          id?: string
          motivo: string
          observacoes?: string | null
          pet_id: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          veterinario_id: string
        }
        Update: {
          admitido_em?: string
          box_id?: string
          cliente_id?: string
          created_at?: string
          crmv?: string
          crmv_uf?: string
          encerrado_em?: string | null
          encerrado_por?: string | null
          encerramento_texto?: string | null
          id?: string
          motivo?: string
          observacoes?: string | null
          pet_id?: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          veterinario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_internacoes_box_id_fkey"
            columns: ["box_id"]
            isOneToOne: false
            referencedRelation: "pet_boxes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacoes_encerrado_por_fkey"
            columns: ["encerrado_por"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacoes_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_internacoes_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_mensagem_modelos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          tenant_id: string
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          tenant_id?: string
          texto: string
          tipo: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          tenant_id?: string
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_mensagem_modelos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_pacote_modelos: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          preco: number
          produto_id: string
          quantidade: number
          servico_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          preco: number
          produto_id: string
          quantidade: number
          servico_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          preco?: number
          produto_id?: string
          quantidade?: number
          servico_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_pacote_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacote_modelos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "pet_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacote_modelos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_pacote_usos: {
        Row: {
          agendamento_id: string
          agendamento_item_id: string
          created_at: string
          desfeito: boolean
          id: string
          pacote_id: string
          tenant_id: string
          usado_em: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          agendamento_item_id: string
          created_at?: string
          desfeito?: boolean
          id?: string
          pacote_id: string
          tenant_id?: string
          usado_em: string
          valor: number
        }
        Update: {
          agendamento_id?: string
          agendamento_item_id?: string
          created_at?: string
          desfeito?: boolean
          id?: string
          pacote_id?: string
          tenant_id?: string
          usado_em?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pet_pacote_usos_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "pet_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacote_usos_agendamento_item_id_fkey"
            columns: ["agendamento_item_id"]
            isOneToOne: false
            referencedRelation: "pet_agendamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacote_usos_pacote_id_fkey"
            columns: ["pacote_id"]
            isOneToOne: false
            referencedRelation: "pet_pacotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacote_usos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_pacotes: {
        Row: {
          cliente_id: string
          comprado_em: string
          created_at: string
          id: string
          modelo_id: string
          motivo: string | null
          pet_id: string
          quantidade: number
          servico_id: string
          situacao: string
          tenant_id: string
          updated_at: string
          validade_dias: number
          valor: number
          vence_em: string
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          comprado_em: string
          created_at?: string
          id?: string
          modelo_id: string
          motivo?: string | null
          pet_id: string
          quantidade: number
          servico_id: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          validade_dias: number
          valor: number
          vence_em: string
          venda_id: string
        }
        Update: {
          cliente_id?: string
          comprado_em?: string
          created_at?: string
          id?: string
          modelo_id?: string
          motivo?: string | null
          pet_id?: string
          quantidade?: number
          servico_id?: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          validade_dias?: number
          valor?: number
          vence_em?: string
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_pacotes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacotes_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "pet_pacote_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacotes_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacotes_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "pet_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacotes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pacotes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: true
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_pesagens: {
        Row: {
          created_at: string
          id: string
          internacao_id: string | null
          observacao: string | null
          pesado_em: string
          peso_kg: number
          pet_id: string
          registrado_por: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          internacao_id?: string | null
          observacao?: string | null
          pesado_em?: string
          peso_kg: number
          pet_id: string
          registrado_por?: string | null
          tenant_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          internacao_id?: string | null
          observacao?: string | null
          pesado_em?: string
          peso_kg?: number
          pet_id?: string
          registrado_por?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_pesagens_internacao_id_fkey"
            columns: ["internacao_id"]
            isOneToOne: false
            referencedRelation: "pet_internacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pesagens_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_pesagens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_profissionais: {
        Row: {
          ativo: boolean
          comissao_percentual: number
          cpf: string | null
          created_at: string
          crf: string | null
          crf_uf: string | null
          crmv: string | null
          crmv_uf: string | null
          filial_id: string | null
          funcao: string
          id: string
          nome: string
          profile_id: string | null
          registro_mapa: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          comissao_percentual?: number
          cpf?: string | null
          created_at?: string
          crf?: string | null
          crf_uf?: string | null
          crmv?: string | null
          crmv_uf?: string | null
          filial_id?: string | null
          funcao?: string
          id?: string
          nome: string
          profile_id?: string | null
          registro_mapa?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          comissao_percentual?: number
          cpf?: string | null
          created_at?: string
          crf?: string | null
          crf_uf?: string | null
          crmv?: string | null
          crmv_uf?: string | null
          filial_id?: string | null
          funcao?: string
          id?: string
          nome?: string
          profile_id?: string | null
          registro_mapa?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_profissionais_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_profissionais_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_profissionais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_racas: {
        Row: {
          ativo: boolean
          created_at: string
          especie: string
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          especie: string
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          especie?: string
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_racas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_receita_modelos: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          itens: NonNullable<Json>
          orientacoes: string | null
          tenant_id: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          itens: NonNullable<Json>
          orientacoes?: string | null
          tenant_id?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          itens?: NonNullable<Json>
          orientacoes?: string | null
          tenant_id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_receita_modelos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_servico_precos: {
        Row: {
          created_at: string
          id: string
          pelagem: string | null
          porte: string | null
          preco: number
          raca: string | null
          servico_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pelagem?: string | null
          porte?: string | null
          preco: number
          raca?: string | null
          servico_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          pelagem?: string | null
          porte?: string | null
          preco?: number
          raca?: string | null
          servico_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_servico_precos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "pet_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_servico_precos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_servicos: {
        Row: {
          ativo: boolean
          categoria: string
          created_at: string
          duracao_min: number
          id: string
          nome: string
          produto_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          duracao_min?: number
          id?: string
          nome: string
          produto_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          duracao_min?: number
          id?: string
          nome?: string
          produto_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_servicos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_servicos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_sinais_parametros: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          tenant_id: string
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          tenant_id?: string
          unidade: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          tenant_id?: string
          unidade?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_sinais_parametros_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_vacinacoes: {
        Row: {
          agendamento_id: string | null
          aplicada_em: string
          aplicador_id: string | null
          cancelada_em: string | null
          cancelada_motivo: string | null
          cancelada_por: string | null
          catalogo_id: string
          created_at: string
          deposito_id: string | null
          dose_numero: number
          dose_tipo: string
          estoque_lote_id: string | null
          id: string
          informado_por: string | null
          local_aplicacao: string | null
          lote: string | null
          nome: string
          observacoes: string | null
          origem: string
          pet_id: string
          proxima_dose_em: string | null
          registrado_por: string | null
          situacao: string
          tenant_id: string
          tipo: string
          validade_lote: string | null
          veterinario_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          aplicada_em: string
          aplicador_id?: string | null
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          catalogo_id: string
          created_at?: string
          deposito_id?: string | null
          dose_numero: number
          dose_tipo: string
          estoque_lote_id?: string | null
          id?: string
          informado_por?: string | null
          local_aplicacao?: string | null
          lote?: string | null
          nome: string
          observacoes?: string | null
          origem: string
          pet_id: string
          proxima_dose_em?: string | null
          registrado_por?: string | null
          situacao?: string
          tenant_id?: string
          tipo: string
          validade_lote?: string | null
          veterinario_id?: string | null
        }
        Update: {
          agendamento_id?: string | null
          aplicada_em?: string
          aplicador_id?: string | null
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          catalogo_id?: string
          created_at?: string
          deposito_id?: string | null
          dose_numero?: number
          dose_tipo?: string
          estoque_lote_id?: string | null
          id?: string
          informado_por?: string | null
          local_aplicacao?: string | null
          lote?: string | null
          nome?: string
          observacoes?: string | null
          origem?: string
          pet_id?: string
          proxima_dose_em?: string | null
          registrado_por?: string | null
          situacao?: string
          tenant_id?: string
          tipo?: string
          validade_lote?: string | null
          veterinario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_vacinacoes_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "pet_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_vacinacoes_aplicador_id_fkey"
            columns: ["aplicador_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_vacinacoes_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "pet_vacinas_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_vacinacoes_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_vacinacoes_estoque_lote_id_fkey"
            columns: ["estoque_lote_id"]
            isOneToOne: false
            referencedRelation: "estoque_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_vacinacoes_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_vacinacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_vacinacoes_veterinario_id_fkey"
            columns: ["veterinario_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_vacinas_catalogo: {
        Row: {
          ativo: boolean
          created_at: string
          doses_serie: number
          especie: string
          id: string
          idade_minima_dias: number | null
          intervalo_serie_dias: number | null
          nome: string
          produto_id: string
          reforco_dias: number
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          doses_serie?: number
          especie?: string
          id?: string
          idade_minima_dias?: number | null
          intervalo_serie_dias?: number | null
          nome: string
          produto_id: string
          reforco_dias: number
          tenant_id?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          doses_serie?: number
          especie?: string
          id?: string
          idade_minima_dias?: number | null
          intervalo_serie_dias?: number | null
          nome?: string
          produto_id?: string
          reforco_dias?: number
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_vacinas_catalogo_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_vacinas_catalogo_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          alergias: string | null
          ativo: boolean
          castrado: boolean | null
          cliente_id: string
          created_at: string
          especie: string
          foto: string | null
          id: string
          microchip: string | null
          nascimento: string | null
          nome: string
          obito: boolean
          obito_em: string | null
          observacoes: string | null
          pelagem: string | null
          peso_kg: number | null
          porte: string | null
          raca: string | null
          sexo: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alergias?: string | null
          ativo?: boolean
          castrado?: boolean | null
          cliente_id: string
          created_at?: string
          especie?: string
          foto?: string | null
          id?: string
          microchip?: string | null
          nascimento?: string | null
          nome: string
          obito?: boolean
          obito_em?: string | null
          observacoes?: string | null
          pelagem?: string | null
          peso_kg?: number | null
          porte?: string | null
          raca?: string | null
          sexo?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          alergias?: string | null
          ativo?: boolean
          castrado?: boolean | null
          cliente_id?: string
          created_at?: string
          especie?: string
          foto?: string | null
          id?: string
          microchip?: string | null
          nascimento?: string | null
          nome?: string
          obito?: boolean
          obito_em?: string | null
          observacoes?: string | null
          pelagem?: string | null
          peso_kg?: number | null
          porte?: string | null
          raca?: string | null
          sexo?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pets_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_acessos: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          pet_id: string
          ref_id: string
          tenant_id: string
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          pet_id: string
          ref_id: string
          tenant_id: string
          tipo: string
          user_id: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          pet_id?: string
          ref_id?: string
          tenant_id?: string
          tipo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_acessos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_acessos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_acessos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_convites: {
        Row: {
          cliente_id: string
          codigo_hash: string
          created_at: string
          criado_por: string
          expira_em: string
          id: string
          revogado_em: string | null
          revogado_por: string | null
          tenant_id: string
          usado_em: string | null
          usado_por: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          codigo_hash: string
          created_at?: string
          criado_por?: string
          expira_em: string
          id?: string
          revogado_em?: string | null
          revogado_por?: string | null
          tenant_id?: string
          usado_em?: string | null
          usado_por?: string | null
        }
        Update: {
          cliente_id?: string
          codigo_hash?: string
          created_at?: string
          criado_por?: string
          expira_em?: string
          id?: string
          revogado_em?: string | null
          revogado_por?: string | null
          tenant_id?: string
          usado_em?: string | null
          usado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_convites_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_convites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_liberacoes: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          liberado_por: string
          pet_id: string
          ref_id: string
          retirado_em: string | null
          retirado_por: string | null
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          liberado_por: string
          pet_id: string
          ref_id: string
          retirado_em?: string | null
          retirado_por?: string | null
          tenant_id?: string
          tipo: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          liberado_por?: string
          pet_id?: string
          ref_id?: string
          retirado_em?: string | null
          retirado_por?: string | null
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_liberacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_liberacoes_liberado_por_fkey"
            columns: ["liberado_por"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_liberacoes_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_liberacoes_retirado_por_fkey"
            columns: ["retirado_por"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_liberacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_tentativas: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      portal_vinculos: {
        Row: {
          cliente_id: string
          convite_id: string | null
          created_at: string
          id: string
          revogado_em: string | null
          revogado_motivo: string | null
          revogado_por: string | null
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          convite_id?: string | null
          created_at?: string
          id?: string
          revogado_em?: string | null
          revogado_motivo?: string | null
          revogado_por?: string | null
          tenant_id: string
          user_id: string
        }
        Update: {
          cliente_id?: string
          convite_id?: string | null
          created_at?: string
          id?: string
          revogado_em?: string | null
          revogado_motivo?: string | null
          revogado_por?: string | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_vinculos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_vinculos_convite_id_fkey"
            columns: ["convite_id"]
            isOneToOne: false
            referencedRelation: "portal_convites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_vinculos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      premiacao_abatimentos: {
        Row: {
          conta_receber_id: string
          created_at: string
          data: string
          id: string
          observacao: string | null
          profissional_id: string
          tenant_id: string
          usuario_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          conta_receber_id: string
          created_at?: string
          data?: string
          id?: string
          observacao?: string | null
          profissional_id: string
          tenant_id: string
          usuario_id?: string | null
          valor: number
        }
        Update: {
          conta_receber_id?: string
          created_at?: string
          data?: string
          id?: string
          observacao?: string | null
          profissional_id?: string
          tenant_id?: string
          usuario_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "premiacao_abatimentos_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premiacao_abatimentos_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      premiacoes: {
        Row: {
          cliente_id: string | null
          created_at: string
          forma_pagamento: string | null
          id: string
          observacao: string | null
          pago_em: string | null
          pedido_id: string | null
          percentual: number
          profissional_id: string
          situacao: string
          tenant_id: string
          updated_at: string
          valor: number
          valor_base: number
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          observacao?: string | null
          pago_em?: string | null
          pedido_id?: string | null
          percentual?: number
          profissional_id: string
          situacao?: string
          tenant_id: string
          updated_at?: string
          valor?: number
          valor_base?: number
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          observacao?: string | null
          pago_em?: string | null
          pedido_id?: string | null
          percentual?: number
          profissional_id?: string
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor?: number
          valor_base?: number
        }
        Relationships: [
          {
            foreignKeyName: "premiacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premiacoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premiacoes_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_conversoes: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          fator: number
          id: string
          produto_id: string
          tenant_id: string
          unidade: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          fator?: number
          id?: string
          produto_id: string
          tenant_id: string
          unidade: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          fator?: number
          id?: string
          produto_id?: string
          tenant_id?: string
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_conversoes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_conversoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_formacao_preco: {
        Row: {
          atualizado_por: string | null
          dados: NonNullable<Json>
          produto_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string | null
          dados?: NonNullable<Json>
          produto_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          atualizado_por?: string | null
          dados?: NonNullable<Json>
          produto_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_formacao_preco_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_variacoes: {
        Row: {
          ativo: boolean
          codigo_barras: string | null
          cor: string | null
          created_at: string
          id: string
          preco_venda: number | null
          produto_id: string
          tamanho: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo_barras?: string | null
          cor?: string | null
          created_at?: string
          id?: string
          preco_venda?: number | null
          produto_id: string
          tamanho: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          codigo_barras?: string | null
          cor?: string | null
          created_at?: string
          id?: string
          preco_venda?: number | null
          produto_id?: string
          tamanho?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_variacoes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_variacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          aliquota_icms: number
          altura: number | null
          ativo: boolean
          categoria_id: string | null
          cclasstrib: string | null
          cest: string | null
          cfop: string | null
          codigo_barras: string | null
          codigo_interno: string
          comprimento: number | null
          controla_estoque: boolean
          controla_lote: boolean
          created_at: string
          cst_csosn: string | null
          cst_ibs_cbs: string | null
          custo: number
          dados_modulo: NonNullable<Json>
          deleted_at: string | null
          descricao: string
          descricao_resumida: string | null
          estoque_maximo: number
          estoque_minimo: number
          fabricante: string | null
          fator_conversao: number
          fornecedor_id: string | null
          granel_fator: number | null
          granel_produto_id: string | null
          id: string
          imagem_url: string | null
          largura: number | null
          localizacao: string | null
          marca: string | null
          ncm: string | null
          origem_mercadoria: string | null
          peso: number | null
          preco_venda: number
          tenant_id: string
          unidade: string
          unidade_compra: string | null
          unidade_venda: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliquota_icms?: number
          altura?: number | null
          ativo?: boolean
          categoria_id?: string | null
          cclasstrib?: string | null
          cest?: string | null
          cfop?: string | null
          codigo_barras?: string | null
          codigo_interno: string
          comprimento?: number | null
          controla_estoque?: boolean
          controla_lote?: boolean
          created_at?: string
          cst_csosn?: string | null
          cst_ibs_cbs?: string | null
          custo?: number
          dados_modulo?: NonNullable<Json>
          deleted_at?: string | null
          descricao: string
          descricao_resumida?: string | null
          estoque_maximo?: number
          estoque_minimo?: number
          fabricante?: string | null
          fator_conversao?: number
          fornecedor_id?: string | null
          granel_fator?: number | null
          granel_produto_id?: string | null
          id?: string
          imagem_url?: string | null
          largura?: number | null
          localizacao?: string | null
          marca?: string | null
          ncm?: string | null
          origem_mercadoria?: string | null
          peso?: number | null
          preco_venda?: number
          tenant_id: string
          unidade?: string
          unidade_compra?: string | null
          unidade_venda?: string | null
          updated_at?: string
        }
        Update: {
          aliquota_icms?: number
          altura?: number | null
          ativo?: boolean
          categoria_id?: string | null
          cclasstrib?: string | null
          cest?: string | null
          cfop?: string | null
          codigo_barras?: string | null
          codigo_interno?: string
          comprimento?: number | null
          controla_estoque?: boolean
          controla_lote?: boolean
          created_at?: string
          cst_csosn?: string | null
          cst_ibs_cbs?: string | null
          custo?: number
          dados_modulo?: NonNullable<Json>
          deleted_at?: string | null
          descricao?: string
          descricao_resumida?: string | null
          estoque_maximo?: number
          estoque_minimo?: number
          fabricante?: string | null
          fator_conversao?: number
          fornecedor_id?: string | null
          granel_fator?: number | null
          granel_produto_id?: string | null
          id?: string
          imagem_url?: string | null
          largura?: number | null
          localizacao?: string | null
          marca?: string | null
          ncm?: string | null
          origem_mercadoria?: string | null
          peso?: number | null
          preco_venda?: number
          tenant_id?: string
          unidade?: string
          unidade_compra?: string | null
          unidade_venda?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_granel_produto_id_fkey"
            columns: ["granel_produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ativo: boolean
          cargo: string | null
          codigo: string | null
          created_at: string
          data_admissao: string | null
          data_demissao: string | null
          email: string | null
          empresa_id: string | null
          filial_id: string | null
          id: string
          nome: string
          pode_abrir_caixa: boolean
          pode_ver_fechamento: boolean
          telefone: string | null
          tenant_id: string | null
          updated_at: string
          usuario: string | null
          vender_outras_lojas: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cargo?: string | null
          codigo?: string | null
          created_at?: string
          data_admissao?: string | null
          data_demissao?: string | null
          email?: string | null
          empresa_id?: string | null
          filial_id?: string | null
          id: string
          nome?: string
          pode_abrir_caixa?: boolean
          pode_ver_fechamento?: boolean
          telefone?: string | null
          tenant_id?: string | null
          updated_at?: string
          usuario?: string | null
          vender_outras_lojas?: boolean
        }
        Update: {
          ativo?: boolean
          cargo?: string | null
          codigo?: string | null
          created_at?: string
          data_admissao?: string | null
          data_demissao?: string | null
          email?: string | null
          empresa_id?: string | null
          filial_id?: string | null
          id?: string
          nome?: string
          pode_abrir_caixa?: boolean
          pode_ver_fechamento?: boolean
          telefone?: string | null
          tenant_id?: string | null
          updated_at?: string
          usuario?: string | null
          vender_outras_lojas?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "profiles_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profissionais: {
        Row: {
          ativo: boolean
          chave_pix: string | null
          cliente_id: string | null
          cnpj: string | null
          codigo: string | null
          cpf: string | null
          created_at: string
          email: string | null
          empresa_id: string | null
          id: string
          nome: string
          observacoes: string | null
          percentual_premio: number
          telefone: string | null
          tenant_id: string
          tipo: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          chave_pix?: string | null
          cliente_id?: string | null
          cnpj?: string | null
          codigo?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          percentual_premio?: number
          telefone?: string | null
          tenant_id: string
          tipo?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          ativo?: boolean
          chave_pix?: string | null
          cliente_id?: string | null
          cnpj?: string | null
          codigo?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          percentual_premio?: number
          telefone?: string | null
          tenant_id?: string
          tipo?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profissionais_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profissionais_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_legislacao_avisos: {
        Row: {
          email_ativo: boolean
          id: boolean
          telefones: string[]
          updated_at: string
          updated_by: string | null
          whatsapp_ativo: boolean
        }
        ComputedFields: never
        Insert: {
          email_ativo?: boolean
          id?: boolean
          telefones?: string[]
          updated_at?: string
          updated_by?: string | null
          whatsapp_ativo?: boolean
        }
        Update: {
          email_ativo?: boolean
          id?: boolean
          telefones?: string[]
          updated_at?: string
          updated_by?: string | null
          whatsapp_ativo?: boolean
        }
        Relationships: []
      }
      radar_legislacao_execucoes: {
        Row: {
          concluido_em: string | null
          id: string
          iniciado_em: string
          origem: string
          resumo: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          concluido_em?: string | null
          id?: string
          iniciado_em?: string
          origem?: string
          resumo?: NonNullable<Json>
        }
        Update: {
          concluido_em?: string | null
          id?: string
          iniciado_em?: string
          origem?: string
          resumo?: NonNullable<Json>
        }
        Relationships: []
      }
      radar_legislacao_itens: {
        Row: {
          area: string
          aviso_email_em: string | null
          aviso_erro: string | null
          aviso_whatsapp_em: string | null
          chamado_id: string | null
          chamado_numero: string | null
          chave: string
          created_at: string
          erro: string | null
          fonte: string
          id: string
          publicado_em: string | null
          resumo: string | null
          situacao: string
          tentativas: number
          titulo: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          area: string
          aviso_email_em?: string | null
          aviso_erro?: string | null
          aviso_whatsapp_em?: string | null
          chamado_id?: string | null
          chamado_numero?: string | null
          chave: string
          created_at?: string
          erro?: string | null
          fonte: string
          id?: string
          publicado_em?: string | null
          resumo?: string | null
          situacao?: string
          tentativas?: number
          titulo: string
          updated_at?: string
          url: string
        }
        Update: {
          area?: string
          aviso_email_em?: string | null
          aviso_erro?: string | null
          aviso_whatsapp_em?: string | null
          chamado_id?: string | null
          chamado_numero?: string | null
          chave?: string
          created_at?: string
          erro?: string | null
          fonte?: string
          id?: string
          publicado_em?: string | null
          resumo?: string | null
          situacao?: string
          tentativas?: number
          titulo?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      restaurante_chamados: {
        Row: {
          atendido_em: string | null
          atendido_por: string | null
          criado_em: string
          id: string
          mesa_id: string
          motivo: string
          motivo_id: string | null
          situacao: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atendido_em?: string | null
          atendido_por?: string | null
          criado_em?: string
          id?: string
          mesa_id: string
          motivo: string
          motivo_id?: string | null
          situacao?: string
          tenant_id: string
        }
        Update: {
          atendido_em?: string | null
          atendido_por?: string | null
          criado_em?: string
          id?: string
          mesa_id?: string
          motivo?: string
          motivo_id?: string | null
          situacao?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_chamados_mesa_fk"
            columns: ["mesa_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "mesas"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "restaurante_chamados_motivo_fk"
            columns: ["motivo_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "restaurante_chamados_motivos"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "restaurante_chamados_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurante_chamados_motivos: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          ordem: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_chamados_motivos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurante_config: {
        Row: {
          baixa_estoque: boolean
          buffet_livre_ativo: boolean
          buffet_livre_preco: number | null
          cardapio_online: boolean
          chamar_garcom: boolean
          deposito_id: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baixa_estoque?: boolean
          buffet_livre_ativo?: boolean
          buffet_livre_preco?: number | null
          cardapio_online?: boolean
          chamar_garcom?: boolean
          deposito_id?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          baixa_estoque?: boolean
          buffet_livre_ativo?: boolean
          buffet_livre_preco?: number | null
          cardapio_online?: boolean
          chamar_garcom?: boolean
          deposito_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_config_deposito_fk"
            columns: ["deposito_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "restaurante_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurante_entregadores: {
        Row: {
          ativo: boolean
          created_at: string
          diaria: number
          id: string
          nome: string
          taxa_por_entrega: number
          telefone: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          diaria?: number
          id?: string
          nome: string
          taxa_por_entrega?: number
          telefone?: string | null
          tenant_id?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          diaria?: number
          id?: string
          nome?: string
          taxa_por_entrega?: number
          telefone?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_entregadores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurante_pedidos_externos: {
        Row: {
          canal: string
          codigo_externo: string
          comanda_id: string | null
          decidido_em: string | null
          decidido_por: string | null
          id: string
          motivo: string | null
          numero_exibicao: string | null
          pedido: NonNullable<Json>
          recebido_em: string
          situacao: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          canal: string
          codigo_externo: string
          comanda_id?: string | null
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          motivo?: string | null
          numero_exibicao?: string | null
          pedido: NonNullable<Json>
          recebido_em?: string
          situacao?: string
          tenant_id: string
        }
        Update: {
          canal?: string
          codigo_externo?: string
          comanda_id?: string | null
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          motivo?: string | null
          numero_exibicao?: string | null
          pedido?: NonNullable<Json>
          recebido_em?: string
          situacao?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_pedidos_externos_comanda_fk"
            columns: ["comanda_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "comandas"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "restaurante_pedidos_externos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurante_pracas: {
        Row: {
          ativo: boolean
          codigo: string
          created_at: string
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          created_at?: string
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          codigo?: string
          created_at?: string
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_pracas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurante_senhas_contador: {
        Row: {
          data: string
          filial_chave: string
          tenant_id: string
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          data: string
          filial_chave: string
          tenant_id: string
          ultimo?: number
        }
        Update: {
          data?: string
          filial_chave?: string
          tenant_id?: string
          ultimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_senhas_contador_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurante_taras: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          peso_g: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          peso_g: number
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          peso_g?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_taras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurante_zonas_entrega: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          taxa: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          taxa?: number
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          taxa?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurante_zonas_entrega_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissoes: {
        Row: {
          id: string
          modulo: string
          pode_criar: boolean
          pode_editar: boolean
          pode_excluir: boolean
          pode_ver: boolean
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          modulo: string
          pode_criar?: boolean
          pode_editar?: boolean
          pode_excluir?: boolean
          pode_ver?: boolean
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
        }
        Update: {
          id?: string
          modulo?: string
          pode_criar?: boolean
          pode_editar?: boolean
          pode_excluir?: boolean
          pode_ver?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_clientes: {
        Row: {
          admin_criado_em: string | null
          admin_email: string | null
          admin_user_id: string | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          cobranca_automatica: boolean
          complemento: string | null
          created_at: string
          dia_vencimento: number
          documento: string | null
          email: string | null
          endereco: string | null
          filiais_extras: number
          gateway_cliente_id: string | null
          id: string
          implantacao_paga: boolean
          inicio: string
          link_acesso: string | null
          nome: string
          numero: string | null
          observacoes: string | null
          plano_id: string | null
          prazo_meses: number
          responsavel: string | null
          situacao: string
          suspenso_automaticamente: boolean
          telefone: string | null
          tenant_id: string | null
          teste_ate: string | null
          uf: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          admin_criado_em?: string | null
          admin_email?: string | null
          admin_user_id?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cobranca_automatica?: boolean
          complemento?: string | null
          created_at?: string
          dia_vencimento?: number
          documento?: string | null
          email?: string | null
          endereco?: string | null
          filiais_extras?: number
          gateway_cliente_id?: string | null
          id?: string
          implantacao_paga?: boolean
          inicio?: string
          link_acesso?: string | null
          nome: string
          numero?: string | null
          observacoes?: string | null
          plano_id?: string | null
          prazo_meses?: number
          responsavel?: string | null
          situacao?: string
          suspenso_automaticamente?: boolean
          telefone?: string | null
          tenant_id?: string | null
          teste_ate?: string | null
          uf?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          admin_criado_em?: string | null
          admin_email?: string | null
          admin_user_id?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cobranca_automatica?: boolean
          complemento?: string | null
          created_at?: string
          dia_vencimento?: number
          documento?: string | null
          email?: string | null
          endereco?: string | null
          filiais_extras?: number
          gateway_cliente_id?: string | null
          id?: string
          implantacao_paga?: boolean
          inicio?: string
          link_acesso?: string | null
          nome?: string
          numero?: string | null
          observacoes?: string | null
          plano_id?: string | null
          prazo_meses?: number
          responsavel?: string | null
          situacao?: string
          suspenso_automaticamente?: boolean
          telefone?: string | null
          tenant_id?: string | null
          teste_ate?: string | null
          uf?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saas_clientes_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "saas_planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_clientes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_config: {
        Row: {
          banco: string | null
          beneficiario: string
          chave_pix: string | null
          cidade: string
          documento: string | null
          email_cobranca: string | null
          id: boolean
          instrucoes: string | null
          updated_at: string
          whatsapp_cobranca: string | null
        }
        ComputedFields: never
        Insert: {
          banco?: string | null
          beneficiario?: string
          chave_pix?: string | null
          cidade?: string
          documento?: string | null
          email_cobranca?: string | null
          id?: boolean
          instrucoes?: string | null
          updated_at?: string
          whatsapp_cobranca?: string | null
        }
        Update: {
          banco?: string | null
          beneficiario?: string
          chave_pix?: string | null
          cidade?: string
          documento?: string | null
          email_cobranca?: string | null
          id?: boolean
          instrucoes?: string | null
          updated_at?: string
          whatsapp_cobranca?: string | null
        }
        Relationships: []
      }
      saas_contas_pagar: {
        Row: {
          categoria: string | null
          cliente_id: string | null
          created_at: string
          descricao: string
          forma_pagamento: string | null
          fornecedor: string | null
          id: string
          loja_id: string | null
          observacoes: string | null
          pago_em: string | null
          situacao: string
          updated_at: string
          valor: number
          valor_pago: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          cliente_id?: string | null
          created_at?: string
          descricao: string
          forma_pagamento?: string | null
          fornecedor?: string | null
          id?: string
          loja_id?: string | null
          observacoes?: string | null
          pago_em?: string | null
          situacao?: string
          updated_at?: string
          valor?: number
          valor_pago?: number
          vencimento: string
        }
        Update: {
          categoria?: string | null
          cliente_id?: string | null
          created_at?: string
          descricao?: string
          forma_pagamento?: string | null
          fornecedor?: string | null
          id?: string
          loja_id?: string | null
          observacoes?: string | null
          pago_em?: string | null
          situacao?: string
          updated_at?: string
          valor?: number
          valor_pago?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "saas_contas_pagar_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "saas_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_contas_pagar_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "saas_lojas"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_faturas: {
        Row: {
          boleto_linha_digitavel: string | null
          boleto_url: string | null
          cliente_id: string
          competencia: string | null
          created_at: string
          descricao: string
          enviado_canal: string | null
          enviado_em: string | null
          forma_cobranca: string | null
          forma_pagamento: string | null
          gateway_cobranca_id: string | null
          gateway_evento_em: string | null
          gateway_status: string | null
          gateway_url: string | null
          id: string
          observacao: string | null
          pago_em: string | null
          pix_copia_cola: string | null
          tipo: string
          updated_at: string
          valor: number
          valor_pago: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          boleto_linha_digitavel?: string | null
          boleto_url?: string | null
          cliente_id: string
          competencia?: string | null
          created_at?: string
          descricao: string
          enviado_canal?: string | null
          enviado_em?: string | null
          forma_cobranca?: string | null
          forma_pagamento?: string | null
          gateway_cobranca_id?: string | null
          gateway_evento_em?: string | null
          gateway_status?: string | null
          gateway_url?: string | null
          id?: string
          observacao?: string | null
          pago_em?: string | null
          pix_copia_cola?: string | null
          tipo?: string
          updated_at?: string
          valor?: number
          valor_pago?: number
          vencimento: string
        }
        Update: {
          boleto_linha_digitavel?: string | null
          boleto_url?: string | null
          cliente_id?: string
          competencia?: string | null
          created_at?: string
          descricao?: string
          enviado_canal?: string | null
          enviado_em?: string | null
          forma_cobranca?: string | null
          forma_pagamento?: string | null
          gateway_cobranca_id?: string | null
          gateway_evento_em?: string | null
          gateway_status?: string | null
          gateway_url?: string | null
          id?: string
          observacao?: string | null
          pago_em?: string | null
          pix_copia_cola?: string | null
          tipo?: string
          updated_at?: string
          valor?: number
          valor_pago?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "saas_faturas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "saas_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_lojas: {
        Row: {
          abertura: string | null
          apelido: string | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          cliente_id: string
          complemento: string | null
          created_at: string
          documento: string | null
          email: string | null
          endereco: string | null
          id: string
          implantacao_paga: boolean
          nome: string
          numero: string | null
          observacoes: string | null
          responsavel: string | null
          situacao: string
          telefone: string | null
          tipo: string
          uf: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          abertura?: string | null
          apelido?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cliente_id: string
          complemento?: string | null
          created_at?: string
          documento?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          implantacao_paga?: boolean
          nome: string
          numero?: string | null
          observacoes?: string | null
          responsavel?: string | null
          situacao?: string
          telefone?: string | null
          tipo?: string
          uf?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          abertura?: string | null
          apelido?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cliente_id?: string
          complemento?: string | null
          created_at?: string
          documento?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          implantacao_paga?: boolean
          nome?: string
          numero?: string | null
          observacoes?: string | null
          responsavel?: string | null
          situacao?: string
          telefone?: string | null
          tipo?: string
          uf?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saas_lojas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "saas_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_operadores: {
        Row: {
          created_at: string
          nome: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          nome?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          nome?: string | null
          user_id?: string
        }
        Relationships: []
      }
      saas_planos: {
        Row: {
          ativo: boolean
          codigo: string
          created_at: string
          dias_teste: number
          id: string
          nome: string
          ordem: number
          prazo_meses: number
          recursos: string[]
          resumo: string | null
          updated_at: string
          valor_filial_extra: number
          valor_implantacao: number
          valor_mensal: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          created_at?: string
          dias_teste?: number
          id?: string
          nome: string
          ordem?: number
          prazo_meses?: number
          recursos?: string[]
          resumo?: string | null
          updated_at?: string
          valor_filial_extra?: number
          valor_implantacao?: number
          valor_mensal?: number
        }
        Update: {
          ativo?: boolean
          codigo?: string
          created_at?: string
          dias_teste?: number
          id?: string
          nome?: string
          ordem?: number
          prazo_meses?: number
          recursos?: string[]
          resumo?: string | null
          updated_at?: string
          valor_filial_extra?: number
          valor_implantacao?: number
          valor_mensal?: number
        }
        Relationships: []
      }
      shopee_lojas: {
        Row: {
          ativo: boolean
          created_at: string
          deposito_id: string | null
          emitir_nfe: boolean
          empresa_id: string
          id: string
          nome: string | null
          shop_id: number
          tenant_id: string
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          deposito_id?: string | null
          emitir_nfe?: boolean
          empresa_id: string
          id?: string
          nome?: string | null
          shop_id: number
          tenant_id: string
          updated_at?: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          deposito_id?: string | null
          emitir_nfe?: boolean
          empresa_id?: string
          id?: string
          nome?: string | null
          shop_id?: number
          tenant_id?: string
          updated_at?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopee_lojas_deposito_id_fkey"
            columns: ["deposito_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopee_lojas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      shopee_pedidos: {
        Row: {
          comprador: string | null
          created_at: string
          detalhe: Json | null
          empresa_id: string
          erro: string | null
          id: string
          nfe_id: string | null
          order_sn: string
          pedido_id: string | null
          shop_id: number
          situacao: string
          status_shopee: string
          total: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comprador?: string | null
          created_at?: string
          detalhe?: Json | null
          empresa_id: string
          erro?: string | null
          id?: string
          nfe_id?: string | null
          order_sn: string
          pedido_id?: string | null
          shop_id: number
          situacao?: string
          status_shopee: string
          total?: number | null
          updated_at?: string
        }
        Update: {
          comprador?: string | null
          created_at?: string
          detalhe?: Json | null
          empresa_id?: string
          erro?: string | null
          id?: string
          nfe_id?: string | null
          order_sn?: string
          pedido_id?: string | null
          shop_id?: number
          situacao?: string
          status_shopee?: string
          total?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopee_pedidos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopee_pedidos_nfe_id_fkey"
            columns: ["nfe_id"]
            isOneToOne: false
            referencedRelation: "nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopee_pedidos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      shopee_preferencias: {
        Row: {
          estoque: boolean
          pedidos: boolean
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          estoque?: boolean
          pedidos?: boolean
          tenant_id: string
          updated_at?: string
        }
        Update: {
          estoque?: boolean
          pedidos?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopee_preferencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      shopee_produtos: {
        Row: {
          ativo: boolean
          created_at: string
          empresa_id: string
          enviado_em: string | null
          erro: string | null
          id: string
          item_id: number
          model_id: number
          preco: number
          produto_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          empresa_id: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          item_id: number
          model_id?: number
          preco: number
          produto_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          empresa_id?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          item_id?: number
          model_id?: number
          preco?: number
          produto_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopee_produtos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopee_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      shopee_tokens: {
        Row: {
          access_token: string
          expira_em: string
          refresh_token: string
          shop_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          expira_em: string
          refresh_token: string
          shop_id: number
          updated_at?: string
        }
        Update: {
          access_token?: string
          expira_em?: string
          refresh_token?: string
          shop_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopee_tokens_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shopee_lojas"
            referencedColumns: ["shop_id"]
          },
        ]
      }
      sngpc_documentos: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por_nome: string | null
          cnpj_origem: string | null
          comprador_documento: string | null
          comprador_nome: string | null
          comprador_orgao: string | null
          comprador_tipo_documento: number | null
          comprador_uf: string | null
          created_at: string
          data: string
          data_prescricao: string | null
          id: string
          motivo_perda: number | null
          nf_data: string | null
          nf_numero: number | null
          numero_notificacao: string | null
          observacao: string | null
          paciente_idade: number | null
          paciente_nome: string | null
          paciente_sexo: number | null
          paciente_unidade_idade: number | null
          pet_id: string | null
          prescritor_nome: string | null
          prescritor_registro: string | null
          prescritor_uf: string | null
          registrado_nome: string
          registrado_por: string | null
          tenant_id: string
          tipo: string
          tipo_receituario: number | null
        }
        ComputedFields: never
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por_nome?: string | null
          cnpj_origem?: string | null
          comprador_documento?: string | null
          comprador_nome?: string | null
          comprador_orgao?: string | null
          comprador_tipo_documento?: number | null
          comprador_uf?: string | null
          created_at?: string
          data: string
          data_prescricao?: string | null
          id?: string
          motivo_perda?: number | null
          nf_data?: string | null
          nf_numero?: number | null
          numero_notificacao?: string | null
          observacao?: string | null
          paciente_idade?: number | null
          paciente_nome?: string | null
          paciente_sexo?: number | null
          paciente_unidade_idade?: number | null
          pet_id?: string | null
          prescritor_nome?: string | null
          prescritor_registro?: string | null
          prescritor_uf?: string | null
          registrado_nome: string
          registrado_por?: string | null
          tenant_id?: string
          tipo: string
          tipo_receituario?: number | null
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por_nome?: string | null
          cnpj_origem?: string | null
          comprador_documento?: string | null
          comprador_nome?: string | null
          comprador_orgao?: string | null
          comprador_tipo_documento?: number | null
          comprador_uf?: string | null
          created_at?: string
          data?: string
          data_prescricao?: string | null
          id?: string
          motivo_perda?: number | null
          nf_data?: string | null
          nf_numero?: number | null
          numero_notificacao?: string | null
          observacao?: string | null
          paciente_idade?: number | null
          paciente_nome?: string | null
          paciente_sexo?: number | null
          paciente_unidade_idade?: number | null
          pet_id?: string | null
          prescritor_nome?: string | null
          prescritor_registro?: string | null
          prescritor_uf?: string | null
          registrado_nome?: string
          registrado_por?: string | null
          tenant_id?: string
          tipo?: string
          tipo_receituario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sngpc_documentos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sngpc_documentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sngpc_envios: {
        Row: {
          cancelado_motivo: string | null
          created_at: string
          farmaceutico_id: string
          fim: string
          gerado_por_nome: string
          id: string
          inicio: string
          protocolo: string | null
          sha256: string
          situacao: string
          tenant_id: string
          tipo: string
          transmitido_em: string | null
          xml: string
        }
        ComputedFields: never
        Insert: {
          cancelado_motivo?: string | null
          created_at?: string
          farmaceutico_id: string
          fim: string
          gerado_por_nome: string
          id?: string
          inicio: string
          protocolo?: string | null
          sha256: string
          situacao?: string
          tenant_id?: string
          tipo: string
          transmitido_em?: string | null
          xml: string
        }
        Update: {
          cancelado_motivo?: string | null
          created_at?: string
          farmaceutico_id?: string
          fim?: string
          gerado_por_nome?: string
          id?: string
          inicio?: string
          protocolo?: string | null
          sha256?: string
          situacao?: string
          tenant_id?: string
          tipo?: string
          transmitido_em?: string | null
          xml?: string
        }
        Relationships: [
          {
            foreignKeyName: "sngpc_envios_farmaceutico_id_fkey"
            columns: ["farmaceutico_id"]
            isOneToOne: false
            referencedRelation: "pet_profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sngpc_envios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sngpc_itens: {
        Row: {
          created_at: string
          documento_id: string
          id: string
          lote: string
          medicamento_id: string
          quantidade: number
          tenant_id: string
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          documento_id: string
          id?: string
          lote: string
          medicamento_id: string
          quantidade: number
          tenant_id?: string
          validade?: string | null
        }
        Update: {
          created_at?: string
          documento_id?: string
          id?: string
          lote?: string
          medicamento_id?: string
          quantidade?: number
          tenant_id?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sngpc_itens_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "sngpc_documentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sngpc_itens_medicamento_id_fkey"
            columns: ["medicamento_id"]
            isOneToOne: false
            referencedRelation: "sngpc_medicamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sngpc_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sngpc_medicamentos: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          lista: string
          produto_id: string
          registro_ms: string
          tenant_id: string
          unidade_medida: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          lista: string
          produto_id: string
          registro_ms: string
          tenant_id?: string
          unidade_medida: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          lista?: string
          produto_id?: string
          registro_ms?: string
          tenant_id?: string
          unidade_medida?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sngpc_medicamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sngpc_medicamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tabela_preco_itens: {
        Row: {
          created_at: string
          id: string
          preco: number
          produto_id: string
          tabela_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          preco: number
          produto_id: string
          tabela_id: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          preco?: number
          produto_id?: string
          tabela_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tabela_preco_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabela_preco_itens_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "tabelas_preco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabela_preco_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tabelas_preco: {
        Row: {
          ajuste_percentual: number
          ativa: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ajuste_percentual?: number
          ativa?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ajuste_percentual?: number
          ativa?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tabelas_preco_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tecnicos: {
        Row: {
          admissao: string | null
          ativo: boolean
          cargo: string | null
          comissao_percentual: number
          created_at: string
          custo_hora: number
          demissao: string | null
          documento: string | null
          email: string | null
          empresa_id: string | null
          especialidade: string | null
          filial_id: string | null
          id: string
          nome: string
          observacoes: string | null
          telefone: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admissao?: string | null
          ativo?: boolean
          cargo?: string | null
          comissao_percentual?: number
          created_at?: string
          custo_hora?: number
          demissao?: string | null
          documento?: string | null
          email?: string | null
          empresa_id?: string | null
          especialidade?: string | null
          filial_id?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          telefone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          admissao?: string | null
          ativo?: boolean
          cargo?: string | null
          comissao_percentual?: number
          created_at?: string
          custo_hora?: number
          demissao?: string | null
          documento?: string | null
          email?: string | null
          empresa_id?: string | null
          especialidade?: string | null
          filial_id?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          telefone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tecnicos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tecnicos_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
        ]
      }
      tef_config: {
        Row: {
          ativo: boolean
          cnpj_credenciadora: string | null
          codigo_estabelecimento: string | null
          contrato: string | null
          created_at: string
          credenciadora: string
          exigir_nsu: boolean
          filial_id: string | null
          id: string
          modo: string
          observacoes: string | null
          parcelas_max: number
          parcelas_sem_juros: number
          ponte_url: string | null
          taxa_credito: number
          taxa_debito: number
          taxa_parcelado: number
          tenant_id: string
          terminal_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cnpj_credenciadora?: string | null
          codigo_estabelecimento?: string | null
          contrato?: string | null
          created_at?: string
          credenciadora?: string
          exigir_nsu?: boolean
          filial_id?: string | null
          id?: string
          modo?: string
          observacoes?: string | null
          parcelas_max?: number
          parcelas_sem_juros?: number
          ponte_url?: string | null
          taxa_credito?: number
          taxa_debito?: number
          taxa_parcelado?: number
          tenant_id?: string
          terminal_id?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cnpj_credenciadora?: string | null
          codigo_estabelecimento?: string | null
          contrato?: string | null
          created_at?: string
          credenciadora?: string
          exigir_nsu?: boolean
          filial_id?: string | null
          id?: string
          modo?: string
          observacoes?: string | null
          parcelas_max?: number
          parcelas_sem_juros?: number
          ponte_url?: string | null
          taxa_credito?: number
          taxa_debito?: number
          taxa_parcelado?: number
          tenant_id?: string
          terminal_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tef_config_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
        ]
      }
      tef_transacoes: {
        Row: {
          autorizacao: string | null
          bandeira: string | null
          caixa_id: string | null
          created_at: string
          credenciadora: string | null
          filial_id: string | null
          forma: string | null
          id: string
          motivo: string | null
          nsu: string | null
          operador_id: string | null
          parcelas: number
          pedido_id: string | null
          status: string
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          autorizacao?: string | null
          bandeira?: string | null
          caixa_id?: string | null
          created_at?: string
          credenciadora?: string | null
          filial_id?: string | null
          forma?: string | null
          id?: string
          motivo?: string | null
          nsu?: string | null
          operador_id?: string | null
          parcelas?: number
          pedido_id?: string | null
          status: string
          tenant_id: string
          valor?: number
        }
        Update: {
          autorizacao?: string | null
          bandeira?: string | null
          caixa_id?: string | null
          created_at?: string
          credenciadora?: string | null
          filial_id?: string | null
          forma?: string | null
          id?: string
          motivo?: string | null
          nsu?: string | null
          operador_id?: string | null
          parcelas?: number
          pedido_id?: string | null
          status?: string
          tenant_id?: string
          valor?: number
        }
        Relationships: []
      }
      tenants: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          slug?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          slug?: string | null
        }
        Relationships: []
      }
      transferencia_itens: {
        Row: {
          created_at: string
          custo_unitario: number
          id: string
          observacao: string | null
          produto_id: string
          quantidade: number
          quantidade_recebida: number | null
          tenant_id: string
          transferencia_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_unitario?: number
          id?: string
          observacao?: string | null
          produto_id: string
          quantidade: number
          quantidade_recebida?: number | null
          tenant_id: string
          transferencia_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custo_unitario?: number
          id?: string
          observacao?: string | null
          produto_id?: string
          quantidade?: number
          quantidade_recebida?: number | null
          tenant_id?: string
          transferencia_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transferencia_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencia_itens_transferencia_id_fkey"
            columns: ["transferencia_id"]
            isOneToOne: false
            referencedRelation: "transferencias"
            referencedColumns: ["id"]
          },
        ]
      }
      transferencias: {
        Row: {
          created_at: string
          deposito_destino_id: string
          deposito_origem_id: string
          empresa_destino_id: string | null
          empresa_origem_id: string | null
          enviado_em: string | null
          enviado_por: string | null
          filial_destino_id: string | null
          filial_origem_id: string | null
          id: string
          numero: number | null
          observacao: string | null
          recebido_em: string | null
          recebido_por: string | null
          situacao: string
          tenant_id: string
          updated_at: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deposito_destino_id: string
          deposito_origem_id: string
          empresa_destino_id?: string | null
          empresa_origem_id?: string | null
          enviado_em?: string | null
          enviado_por?: string | null
          filial_destino_id?: string | null
          filial_origem_id?: string | null
          id?: string
          numero?: number | null
          observacao?: string | null
          recebido_em?: string | null
          recebido_por?: string | null
          situacao?: string
          tenant_id: string
          updated_at?: string
          valor_total?: number
        }
        Update: {
          created_at?: string
          deposito_destino_id?: string
          deposito_origem_id?: string
          empresa_destino_id?: string | null
          empresa_origem_id?: string | null
          enviado_em?: string | null
          enviado_por?: string | null
          filial_destino_id?: string | null
          filial_origem_id?: string | null
          id?: string
          numero?: number | null
          observacao?: string | null
          recebido_em?: string | null
          recebido_por?: string | null
          situacao?: string
          tenant_id?: string
          updated_at?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "transferencias_deposito_destino_id_fkey"
            columns: ["deposito_destino_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_origem_id_fkey"
            columns: ["deposito_origem_id"]
            isOneToOne: false
            referencedRelation: "depositos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_empresa_destino_id_fkey"
            columns: ["empresa_destino_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_empresa_origem_id_fkey"
            columns: ["empresa_origem_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_filial_destino_id_fkey"
            columns: ["filial_destino_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_filial_origem_id_fkey"
            columns: ["filial_origem_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
        ]
      }
      tributos_aprox_ajuste: {
        Row: {
          aliq_estadual: number
          aliq_importado_federal: number
          aliq_municipal: number
          aliq_nacional_federal: number
          criado_em: string
          criado_por: string | null
          id: string
          motivo: string
          ncm: string
          removido_em: string | null
          removido_por: string | null
          tenant_id: string
          valido_ate: string
        }
        ComputedFields: never
        Insert: {
          aliq_estadual: number
          aliq_importado_federal: number
          aliq_municipal: number
          aliq_nacional_federal: number
          criado_em?: string
          criado_por?: string | null
          id?: string
          motivo: string
          ncm: string
          removido_em?: string | null
          removido_por?: string | null
          tenant_id: string
          valido_ate: string
        }
        Update: {
          aliq_estadual?: number
          aliq_importado_federal?: number
          aliq_municipal?: number
          aliq_nacional_federal?: number
          criado_em?: string
          criado_por?: string | null
          id?: string
          motivo?: string
          ncm?: string
          removido_em?: string | null
          removido_por?: string | null
          tenant_id?: string
          valido_ate?: string
        }
        Relationships: [
          {
            foreignKeyName: "tributos_aprox_ajuste_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tributos_aprox_ncm: {
        Row: {
          aliq_estadual: number
          aliq_importado_federal: number
          aliq_municipal: number
          aliq_nacional_federal: number
          atualizado_em: string
          fonte: string | null
          id: string
          ncm: string
          tenant_id: string
          versao: string | null
          vigencia_fim: string | null
        }
        ComputedFields: never
        Insert: {
          aliq_estadual: number
          aliq_importado_federal: number
          aliq_municipal: number
          aliq_nacional_federal: number
          atualizado_em?: string
          fonte?: string | null
          id?: string
          ncm: string
          tenant_id: string
          versao?: string | null
          vigencia_fim?: string | null
        }
        Update: {
          aliq_estadual?: number
          aliq_importado_federal?: number
          aliq_municipal?: number
          aliq_nacional_federal?: number
          atualizado_em?: string
          fonte?: string | null
          id?: string
          ncm?: string
          tenant_id?: string
          versao?: string | null
          vigencia_fim?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tributos_aprox_ncm_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculos: {
        Row: {
          ativo: boolean
          capacidade_kg: number | null
          capacidade_m3: number | null
          created_at: string
          descricao: string
          empresa_id: string
          filial_id: string | null
          id: string
          observacao: string | null
          placa: string
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          capacidade_kg?: number | null
          capacidade_m3?: number | null
          created_at?: string
          descricao: string
          empresa_id: string
          filial_id?: string | null
          id?: string
          observacao?: string | null
          placa: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          capacidade_kg?: number | null
          capacidade_m3?: number | null
          created_at?: string
          descricao?: string
          empresa_id?: string
          filial_id?: string | null
          id?: string
          observacao?: string | null
          placa?: string
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculos_filial_id_fkey"
            columns: ["filial_id"]
            isOneToOne: false
            referencedRelation: "filiais"
            referencedColumns: ["id"]
          },
        ]
      }
      vendedor_comissao_regras: {
        Row: {
          ativo: boolean
          base: string
          created_at: string
          empresa_id: string | null
          id: string
          observacoes: string | null
          percentual: number
          tenant_id: string
          updated_at: string
          venda_minima: number
          vendedor_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          base?: string
          created_at?: string
          empresa_id?: string | null
          id?: string
          observacoes?: string | null
          percentual?: number
          tenant_id?: string
          updated_at?: string
          venda_minima?: number
          vendedor_id: string
        }
        Update: {
          ativo?: boolean
          base?: string
          created_at?: string
          empresa_id?: string | null
          id?: string
          observacoes?: string | null
          percentual?: number
          tenant_id?: string
          updated_at?: string
          venda_minima?: number
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendedor_comissao_regras_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendedor_comissao_regras_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_assistente_preferencias: {
        Row: {
          agendamentos: boolean
          atualizado_em: string
          boas_vindas: string
          nome: string
          orcamentos: boolean
          responsavel_numero: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          agendamentos?: boolean
          atualizado_em?: string
          boas_vindas?: string
          nome?: string
          orcamentos?: boolean
          responsavel_numero?: string
          tenant_id: string
        }
        Update: {
          agendamentos?: boolean
          atualizado_em?: string
          boas_vindas?: string
          nome?: string
          orcamentos?: boolean
          responsavel_numero?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wa_assistente_preferencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_config: {
        Row: {
          atualizado_em: string
          auto_desde: string | null
          auto_plano: boolean
          auto_pronto: boolean
          auto_reforco: boolean
          auto_retorno: boolean
          conectada_em: string | null
          estado: string
          instancia: string
          numero: string | null
          reforco_dias_antes: number
          reforco_dias_atraso: number
          retorno_dias_antes: number
          retorno_minutos_antes: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          auto_desde?: string | null
          auto_plano?: boolean
          auto_pronto?: boolean
          auto_reforco?: boolean
          auto_retorno?: boolean
          conectada_em?: string | null
          estado?: string
          instancia: string
          numero?: string | null
          reforco_dias_antes?: number
          reforco_dias_atraso?: number
          retorno_dias_antes?: number
          retorno_minutos_antes?: number
          tenant_id?: string
        }
        Update: {
          atualizado_em?: string
          auto_desde?: string | null
          auto_plano?: boolean
          auto_pronto?: boolean
          auto_reforco?: boolean
          auto_retorno?: boolean
          conectada_em?: string | null
          estado?: string
          instancia?: string
          numero?: string | null
          reforco_dias_antes?: number
          reforco_dias_atraso?: number
          retorno_dias_antes?: number
          retorno_minutos_antes?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wa_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_mensagens: {
        Row: {
          cliente_id: string
          created_at: string
          criado_por: string | null
          enviada_em: string | null
          erro: string | null
          id: string
          id_externo: string | null
          jid: string | null
          numero: string
          origem: string
          pet_id: string | null
          proxima_tentativa: string
          referencia: string
          situacao: string
          tenant_id: string
          tentativas: number
          tipo: string
          updated_at: string
          variaveis: NonNullable<Json>
          veiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          criado_por?: string | null
          enviada_em?: string | null
          erro?: string | null
          id?: string
          id_externo?: string | null
          jid?: string | null
          numero: string
          origem?: string
          pet_id?: string | null
          proxima_tentativa?: string
          referencia: string
          situacao?: string
          tenant_id?: string
          tentativas?: number
          tipo: string
          updated_at?: string
          variaveis?: NonNullable<Json>
          veiculo_id?: string | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          criado_por?: string | null
          enviada_em?: string | null
          erro?: string | null
          id?: string
          id_externo?: string | null
          jid?: string | null
          numero?: string
          origem?: string
          pet_id?: string | null
          proxima_tentativa?: string
          referencia?: string
          situacao?: string
          tenant_id?: string
          tentativas?: number
          tipo?: string
          updated_at?: string
          variaveis?: NonNullable<Json>
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wa_mensagens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wa_mensagens_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wa_mensagens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wa_mensagens_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "lr_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_saidas: {
        Row: {
          chave: string
          created_at: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          tenant_id: string
        }
        Update: {
          chave?: string
          created_at?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wa_saidas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_eventos: {
        Row: {
          erro: string | null
          event_id: string
          id: string
          payload: NonNullable<Json>
          processado_em: string | null
          provedor: string
          recebido_em: string
          status: string
          tenant_id: string | null
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          erro?: string | null
          event_id: string
          id?: string
          payload: NonNullable<Json>
          processado_em?: string | null
          provedor: string
          recebido_em?: string
          status?: string
          tenant_id?: string | null
          tentativas?: number
        }
        Update: {
          erro?: string | null
          event_id?: string
          id?: string
          payload?: NonNullable<Json>
          processado_em?: string | null
          provedor?: string
          recebido_em?: string
          status?: string
          tenant_id?: string | null
          tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "webhook_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _backup_restauracao_colunas_ok: {
        Args: { p_linhas: Json; p_tabela: string }
        Returns: undefined
      }
      _baixar_conta_interno: {
        Args: {
          p_caixa_id?: string
          p_conta_id: string
          p_data?: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_observacao?: string
          p_tipo: string
          p_valor: number
        }
        Returns: string
      }
      _clinica_agendamento_avulso: {
        Args: {
          p_categoria: string
          p_inicio: string
          p_pet: string
          p_servico: string
        }
        Returns: string
      }
      _clinica_anexo_dono_ok: {
        Args: { p_atend: string; p_exame: string; p_vet: string }
        Returns: boolean
      }
      _clinica_anexo_pode_enviar: {
        Args: { p_caminho: string }
        Returns: boolean
      }
      _clinica_anexo_pode_ler: { Args: { p_caminho: string }; Returns: boolean }
      _clinica_assinada_pode_enviar: {
        Args: { p_caminho: string }
        Returns: boolean
      }
      _clinica_assinada_pode_ler: {
        Args: { p_caminho: string }
        Returns: boolean
      }
      _clinica_atendimento_json: { Args: { p_id: string }; Returns: Json }
      _clinica_documento_json: { Args: { p_id: string }; Returns: Json }
      _clinica_exame_json: { Args: { p_id: string }; Returns: Json }
      _clinica_exame_meu_aberto: {
        Args: { p_id: string; p_vet: string }
        Returns: {
          aberto_em: string
          atendimento_id: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          created_at: string
          crmv: string
          crmv_uf: string
          data_coleta: string
          data_emissao: string | null
          fechado_em: string | null
          id: string
          laboratorio: string | null
          material: string | null
          modelo_id: string
          nome: string
          observacoes: string | null
          pet_id: string
          situacao: string
          tenant_id: string
          tipo: string
          updated_at: string
          veterinario_id: string
        }
        SetofOptions: {
          from: "*"
          to: "pet_exames"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _clinica_exame_recalcular: {
        Args: { p_exame_id: string }
        Returns: undefined
      }
      _clinica_exame_semear: {
        Args: {
          p_campos: Json
          p_material: string
          p_nome: string
          p_tenant: string
          p_tipo: string
        }
        Returns: boolean
      }
      _clinica_exame_vincular_consulta: {
        Args: { p_atendimento: string; p_exame: string }
        Returns: undefined
      }
      _clinica_exclusao_autorizada: {
        Args: { p_exame: string }
        Returns: boolean
      }
      _clinica_exige_leitura: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _clinica_exige_modelos: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _clinica_fila_acesso: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _clinica_fila_exige_equipe: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _clinica_fila_json: { Args: { p_id: string }; Returns: Json }
      _clinica_movimentar_dose: {
        Args: {
          p_deposito_id: string
          p_documento: string
          p_motivo: string
          p_produto_id: string
          p_tipo: Database["public"]["Enums"]["mov_tipo"]
        }
        Returns: undefined
      }
      _clinica_op_repetida: {
        Args: { p_chave: string; p_tipo: string }
        Returns: Json
      }
      _clinica_op_resultado: {
        Args: { p_chave: string; p_tipo: string }
        Returns: Json
      }
      _clinica_proxima_dose: {
        Args: { p_catalogo_id: string; p_pet_id: string }
        Returns: Json
      }
      _clinica_receita_modelo_itens: { Args: { p_itens: Json }; Returns: Json }
      _clinica_validar_revisao_adendo: {
        Args: { p_antes: Json; p_depois: Json; p_limite: number }
        Returns: undefined
      }
      _clinica_vet: { Args: Record<PropertyKey, never>; Returns: string }
      _contabil_empresa: { Args: { p_empresa_id: string }; Returns: string }
      _contabil_empresa_unica: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _contador_travas_funcoes: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _contador_travas_tabelas: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _cpf_valido: { Args: { p_cpf: string }; Returns: boolean }
      _direto: { Args: Record<PropertyKey, never>; Returns: boolean }
      _empresa_logo_publicavel: {
        Args: { p_caminho: string; p_tenant: string }
        Returns: string
      }
      _financeiro_recorrencia_gerar: {
        Args: { p_ate: string; p_id: string }
        Returns: number
      }
      _fiscal_perfil_json: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["fiscal_perfis"]["Row"],
            Database["public"]["Tables"]["fiscal_perfis"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      _fone_normalizado: { Args: { p_fone: string }; Returns: string }
      _hs_auditar: {
        Args: {
          p_antes: Json
          p_depois: Json
          p_entidade: string
          p_filial: string
          p_id: string
          p_operacao: string
        }
        Returns: undefined
      }
      _hs_cpf_valido: { Args: { p_cpf: string }; Returns: boolean }
      _hs_encerrar_sem_estadia: {
        Args: {
          p_caixa: string
          p_devolver: boolean
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_motivo: string
          p_reserva: string
        }
        Returns: undefined
      }
      _hs_exige_capacidade: {
        Args: { p_adultos: number; p_criancas: number; p_tipo: string }
        Returns: undefined
      }
      _hs_exige_filial: { Args: { p_filial: string }; Returns: undefined }
      _hs_exige_liberado: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _hs_exige_minimo: {
        Args: { p_entrada: string; p_noites: number; p_tipo: string }
        Returns: undefined
      }
      _hs_folio_principal: { Args: { p_reserva: string }; Returns: string }
      _hs_folio_saldo: { Args: { p_folio: string }; Returns: number }
      _hs_gravar_diarias: {
        Args: { p_preservar: boolean; p_ru: string }
        Returns: number
      }
      _hs_hoje: { Args: { p_filial: string }; Returns: string }
      _hs_lancar_diaria: {
        Args: { p_com_taxa?: boolean; p_data: string; p_ru: string }
        Returns: number
      }
      _hs_nfse_rascunho: { Args: { p_folio: string }; Returns: string }
      _hs_precificar: {
        Args: {
          p_adultos: number
          p_criancas: number
          p_entrada: string
          p_saida: string
          p_tipo: string
        }
        Returns: {
          noite: string
          tarifa_id: string
          valor: number
        }[]
      }
      _hs_preco_noite: {
        Args: {
          p_adultos: number
          p_criancas: number
          p_noite: string
          p_tipo: string
        }
        Returns: Record<string, unknown>
      }
      _hs_registrar_pagamento: {
        Args: {
          p_caixa: string
          p_chave: string
          p_folio: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_tipo: string
          p_valor: number
        }
        Returns: string
      }
      _hs_reserva_recalcular: {
        Args: { p_reserva: string }
        Returns: undefined
      }
      _hs_tarifa: { Args: { p_noite: string; p_tipo: string }; Returns: string }
      _imp_erro: {
        Args: { p_linha: number; p_lista: Json; p_msg: string }
        Returns: Json
      }
      _imp_num: { Args: { p_campo: string; p_item: Json }; Returns: number }
      _internacao_aberta: {
        Args: { p_id: string }
        Returns: {
          admitido_em: string
          box_id: string
          cliente_id: string
          created_at: string
          crmv: string
          crmv_uf: string
          encerrado_em: string | null
          encerrado_por: string | null
          encerramento_texto: string | null
          id: string
          motivo: string
          observacoes: string | null
          pet_id: string
          situacao: string
          tenant_id: string
          updated_at: string
          veterinario_id: string
        }
        SetofOptions: {
          from: "*"
          to: "pet_internacoes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _internacao_ator: { Args: { p_so_veterinario: boolean }; Returns: Json }
      _internacao_exige_cobranca: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _internacao_linhas: { Args: { p_id: string }; Returns: Json }
      _internacao_movimentar: {
        Args: {
          p_deposito_id: string
          p_documento: string
          p_motivo: string
          p_produto_id: string
          p_quantidade: number
          p_tipo: Database["public"]["Enums"]["mov_tipo"]
        }
        Returns: undefined
      }
      _locacao_plano_dias: { Args: { p_plano_id: string }; Returns: number }
      _lr_agenda_cfg: {
        Args: { p_tenant: string }
        Returns: {
          conflito_box: boolean
          conflito_lavador: boolean
          exigir_recurso: boolean
        }[]
      }
      _lr_agenda_conflito: {
        Args: {
          p_box: string
          p_fim: string
          p_ignorar: string
          p_ini: string
          p_lavador: string
          p_tenant: string
        }
        Returns: string
      }
      _lr_agenda_ocupar: { Args: { p_id: string }; Returns: undefined }
      _lr_agenda_preco: {
        Args: { p_servico_id: string; p_tipo: string }
        Returns: number
      }
      _lr_agenda_travar: {
        Args: { p_box: string; p_lavador: string; p_tenant: string }
        Returns: undefined
      }
      _lr_assinatura_restam: { Args: { p_id: string }; Returns: number }
      _lr_baixar_insumos: { Args: { p_ordem_id: string }; Returns: undefined }
      _lr_cobertura: {
        Args: { p_servicos: string[]; p_veiculo_id: string }
        Returns: {
          assinatura_id: string
          cobertura: string
          servico_id: string
        }[]
      }
      _lr_exige_liberado: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _lr_fidelidade: { Args: { p_cliente_id: string }; Returns: Json }
      _lr_foto_perfil_ok: { Args: Record<PropertyKey, never>; Returns: boolean }
      _lr_foto_pode_enviar: { Args: { p_caminho: string }; Returns: boolean }
      _lr_foto_pode_ler: { Args: { p_caminho: string }; Returns: boolean }
      _lr_nfse_rascunho: {
        Args: { p_liquido: number; p_ordem_id: string; p_pedido_id: string }
        Returns: string
      }
      _lr_preco: {
        Args: { p_servico_id: string; p_tipo: string }
        Returns: number
      }
      _mf_alcanca: {
        Args: { p_ate: string; p_de: string; p_tenant: string }
        Returns: boolean
      }
      _mf_custo: {
        Args: { p_deposito: string; p_produto: string }
        Returns: number
      }
      _mf_exige_liberado: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _mf_gravar_itens: {
        Args: { p_itens: Json; p_ordem: string }
        Returns: undefined
      }
      _mf_soltar_reserva: { Args: { p_ordem: string }; Returns: undefined }
      _pedido_cobranca: {
        Args: { p_pedido_id: string }
        Returns: Record<string, unknown>
      }
      _pet_cobertura: {
        Args: { p_agendamento_id: string }
        Returns: {
          item_id: string
          pacote_id: string
          restam: number
          servico_id: string
          valor_uso: number
          vence_em: string
        }[]
      }
      _pet_conflito: {
        Args: {
          p_fim: string
          p_ignorar: string
          p_ini: string
          p_prof: string
        }
        Returns: boolean
      }
      _pet_exige_clinica_se_vet: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _pet_linhas_unicas: { Args: { p_linhas: Json }; Returns: undefined }
      _pet_meu_profissional: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _pet_nfse_criar: {
        Args: {
          p_cliente_id: string
          p_itens: Json
          p_liquido: number
          p_natureza: string
          p_pedido_id: string
        }
        Returns: string
      }
      _pet_os_linhas: { Args: { p_os_id: string }; Returns: Json }
      _pet_os_resumo: { Args: { p_pet_id: string }; Returns: Json }
      _pet_os_total: { Args: { p_os_id: string }; Returns: undefined }
      _pet_pacote_restam: { Args: { p_pacote_id: string }; Returns: number }
      _pet_peso_atual: { Args: { p_pet_id: string }; Returns: undefined }
      _pet_produto_avulso: { Args: Record<PropertyKey, never>; Returns: string }
      _pet_racas_exige_acesso: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _pet_venda_confere: {
        Args: { p_exigidos: Json; p_pedido_id: string }
        Returns: undefined
      }
      _pet_venda_valida: {
        Args: { p_chave: string; p_pedido_id: string }
        Returns: string
      }
      _portal_codigo_hash: { Args: { p_codigo: string }; Returns: string }
      _portal_exige_recepcao: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _portal_pet_do_tutor: {
        Args: { p_pet_id: string }
        Returns: {
          cliente_id: string
          tenant_id: string
        }[]
      }
      _produto_dados_modulo_erro: {
        Args: { p_dados: Json; p_ramo: string }
        Returns: string
      }
      _saas_tolerancia_dias: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      _shopee_gestao: { Args: { p_empresa: string }; Returns: boolean }
      _sinal_valor: { Args: { p_texto: string }; Returns: number }
      _sngpc_assinatura: {
        Args: { p_fim: string; p_inicio: string }
        Returns: string
      }
      _sngpc_ator: { Args: Record<PropertyKey, never>; Returns: string }
      _sngpc_cnpj: { Args: Record<PropertyKey, never>; Returns: string }
      _sngpc_exige_periodo_livre: {
        Args: { p_data: string }
        Returns: undefined
      }
      _sngpc_fechado_ate: { Args: Record<PropertyKey, never>; Returns: string }
      _sngpc_lote_ok: {
        Args: { p_lote: string; p_medicamento_id: string }
        Returns: boolean
      }
      _tenant_suspenso: { Args: Record<PropertyKey, never>; Returns: boolean }
      _wa_clinica_liberada: { Args: { p_tenant: string }; Returns: boolean }
      _wa_enfileirar: {
        Args: {
          p_origem: string
          p_reabrir: boolean
          p_ref: string
          p_tenant: string
          p_tipo: string
          p_usuario: string
        }
        Returns: string
      }
      _wa_numero: { Args: { p_texto: string }; Returns: string }
      _wa_retorno_horario_enfileirar: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      _wa_variaveis: {
        Args: { p_ref: string; p_tenant: string; p_tipo: string }
        Returns: Json
      }
      abrir_caixa: {
        Args: { p_filial_id: string; p_valor_abertura?: number }
        Returns: string
      }
      aceite_legal_meu: { Args: { p_versao: string }; Returns: boolean }
      aceite_legal_registrar: { Args: { p_versao: string }; Returns: string }
      assinante_link_sugerido: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      assinatura_situacao: { Args: Record<PropertyKey, never>; Returns: Json }
      assistencia_ordens_relatorio: {
        Args: { p_ate: string; p_de: string; p_filial_id?: string }
        Returns: {
          abertura: string
          cliente: string
          defeito_relatado: string
          desconto: number
          entregue_em: string
          equipamento: string
          filial: string
          filial_id: string
          horas_trabalhadas: number
          laudo: string
          marca: string
          modelo: string
          numero: number
          os_id: string
          prioridade: string
          situacao: string
          tecnico: string
          valor_pecas: number
          valor_servicos: number
          valor_total: number
        }[]
      }
      assistencia_por_filial: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          abertas: number
          canceladas: number
          codigo: string
          em_reparo: number
          encerradas: number
          filial: string
          filial_id: string
          pendentes: number
          ticket_medio: number
          ultima_abertura: string
          valor_pecas: number
          valor_servicos: number
          valor_total: number
        }[]
      }
      atualizar_custo_medio: {
        Args: {
          p_custo: number
          p_deposito_id: string
          p_produto_id: string
          p_qtd_entrada: number
        }
        Returns: number
      }
      backup_drive_reservar: {
        Args: { p_dia: string; p_tenant: string; p_tipos: string[] }
        Returns: string
      }
      backup_restaurar_tabela: {
        Args: {
          p_linhas: Json
          p_tabela: string
          p_tenant: string
          p_usuario?: string
        }
        Returns: Json
      }
      baixa_estornar: {
        Args: { p_baixa_id: string; p_motivo: string }
        Returns: string
      }
      baixar_conta: {
        Args: {
          p_caixa_id?: string
          p_conta_id: string
          p_data?: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_observacao?: string
          p_tipo: string
          p_valor: number
        }
        Returns: string
      }
      baixar_conta_ajustada: {
        Args: {
          p_banco_id?: string
          p_caixa_id?: string
          p_chave: string
          p_conta_id: string
          p_data?: string
          p_desconto: number
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_juros: number
          p_multa: number
          p_observacao?: string
          p_principal: number
          p_tipo: string
          p_valor: number
        }
        Returns: string
      }
      banco_conciliar: {
        Args: { p_conciliado?: boolean; p_mov_id: string }
        Returns: undefined
      }
      banco_conta_padrao: {
        Args: { p_filial?: string; p_tenant: string }
        Returns: string
      }
      banco_extrato_baixar: {
        Args: {
          p_conta_id: string
          p_desconto?: number
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_juros?: number
          p_linha_id: string
          p_multa?: number
          p_principal: number
        }
        Returns: string
      }
      banco_extrato_ignorar: {
        Args: { p_ignorar?: boolean; p_linha_id: string }
        Returns: undefined
      }
      banco_extrato_importar: {
        Args: {
          p_arquivo?: string
          p_conta_id: string
          p_linhas: Json
          p_simular?: boolean
        }
        Returns: Json
      }
      banco_extrato_lancar: {
        Args: { p_categoria?: string; p_linha_id: string }
        Returns: string
      }
      banco_lancar: {
        Args: {
          p_categoria?: string
          p_conta_id: string
          p_data?: string
          p_descricao: string
          p_documento?: string
          p_tipo: string
          p_valor: number
        }
        Returns: string
      }
      banco_saldo: {
        Args: { p_ate?: string; p_conta_id: string }
        Returns: number
      }
      banco_transferir: {
        Args: {
          p_data?: string
          p_destino_id: string
          p_observacao?: string
          p_origem_id: string
          p_valor: number
        }
        Returns: string
      }
      bulario_buscar: {
        Args: {
          p_busca?: string
          p_fabricante?: string
          p_letra?: string
          p_limite?: number
          p_pagina?: number
        }
        Returns: Json
      }
      bulario_favorito_remover: { Args: { p_id: string }; Returns: undefined }
      bulario_favorito_salvar: {
        Args: { p_dose: string; p_id: string; p_validade: string }
        Returns: undefined
      }
      bulario_favoritos: { Args: Record<PropertyKey, never>; Returns: Json }
      bulario_ficha: { Args: { p_id: string }; Returns: Json }
      bulario_importar: { Args: { p_itens: Json }; Returns: number }
      bulario_nota_salvar: {
        Args: { p_dados: Json; p_id: string }
        Returns: undefined
      }
      bulario_resumo: { Args: Record<PropertyKey, never>; Returns: Json }
      bulario_total: { Args: Record<PropertyKey, never>; Returns: number }
      caixa_lancar: {
        Args: {
          p_caixa_id: string
          p_deposito_id?: string
          p_descricao?: string
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_pedido_id?: string
          p_tipo: Database["public"]["Enums"]["caixa_mov_tipo"]
          p_valor: number
        }
        Returns: string
      }
      caixa_movimento: {
        Args: {
          p_caixa_id: string
          p_descricao?: string
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_tipo: Database["public"]["Enums"]["caixa_mov_tipo"]
          p_valor: number
        }
        Returns: string
      }
      cliente_unificar: {
        Args: { p_duplicado: string; p_manter: string }
        Returns: Json
      }
      clinica_adendo_criar: {
        Args: { p_atendimento_id: string; p_texto: string }
        Returns: Json
      }
      clinica_adendo_editar: {
        Args: {
          p_id: string
          p_revisao: number
          p_texto: string
          p_tipo: string
        }
        Returns: undefined
      }
      clinica_anexo_abrir: { Args: { p_id: string }; Returns: Json }
      clinica_anexo_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      clinica_anexo_confirmar: { Args: { p_id: string }; Returns: undefined }
      clinica_anexo_offline_preparar: {
        Args: { p_chave: string; p_dados: Json }
        Returns: Json
      }
      clinica_anexo_preparar: { Args: { p_dados: Json }; Returns: Json }
      clinica_anexos: {
        Args: { p_atendimento_id?: string; p_exame_id?: string }
        Returns: Json
      }
      clinica_aplicadores: { Args: Record<PropertyKey, never>; Returns: Json }
      clinica_atendimento_abrir: {
        Args: { p_agendamento_id: string }
        Returns: Json
      }
      clinica_atendimento_corrigir: {
        Args: { p_dados: Json; p_id: string; p_motivo: string }
        Returns: Json
      }
      clinica_atendimento_fechar: { Args: { p_id: string }; Returns: Json }
      clinica_atendimento_offline: {
        Args: { p_acao: string; p_chave: string; p_dados?: Json; p_id: string }
        Returns: Json
      }
      clinica_atendimento_salvar: {
        Args: { p_dados: Json; p_id: string }
        Returns: Json
      }
      clinica_boxes: { Args: Record<PropertyKey, never>; Returns: Json }
      clinica_cadastro_rapido: {
        Args: { p_chave: string; p_dados: Json }
        Returns: Json
      }
      clinica_cartao_vacinacao: { Args: { p_pet_id: string }; Returns: Json }
      clinica_consulta_data_alterar: {
        Args: {
          p_data: string
          p_data_anterior?: string
          p_id: string
          p_motivo?: string
        }
        Returns: Json
      }
      clinica_documento_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      clinica_documento_contexto: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_documento_emitir: { Args: { p_dados: Json }; Returns: Json }
      clinica_documento_excluir: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      clinica_documento_modelo_excluir: {
        Args: { p_id: string }
        Returns: undefined
      }
      clinica_documento_modelo_salvar: {
        Args: { p_corpo: string; p_tipo: string; p_titulo: string }
        Returns: string
      }
      clinica_documento_obter: { Args: { p_id: string }; Returns: Json }
      clinica_documentos_do_pet: {
        Args: { p_atendimento_id?: string; p_pet_id: string }
        Returns: Json
      }
      clinica_exame_abrir: {
        Args: { p_dados?: Json; p_modelo_id: string; p_pet_id: string }
        Returns: Json
      }
      clinica_exame_adendo_criar: {
        Args: { p_exame_id: string; p_texto: string }
        Returns: Json
      }
      clinica_exame_agenda: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      clinica_exame_agenda_do_pet: { Args: { p_pet_id: string }; Returns: Json }
      clinica_exame_agenda_situacao: {
        Args: { p_id: string; p_situacao: string }
        Returns: undefined
      }
      clinica_exame_agendar: { Args: { p_dados: Json }; Returns: string }
      clinica_exame_campo_mover: {
        Args: { p_campo_id: string; p_delta: number }
        Returns: undefined
      }
      clinica_exame_campo_salvar: { Args: { p_dados: Json }; Returns: string }
      clinica_exame_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      clinica_exame_evolucao: {
        Args: { p_nome: string; p_pet_id: string; p_unidade?: string }
        Returns: Json
      }
      clinica_exame_excluir: {
        Args: { p_confirmado: boolean; p_id: string; p_motivo: string }
        Returns: Json
      }
      clinica_exame_exclusao_acesso: { Args: { p_id: string }; Returns: string }
      clinica_exame_fechar: { Args: { p_id: string }; Returns: Json }
      clinica_exame_get: { Args: { p_id: string }; Returns: Json }
      clinica_exame_modelo_salvar: { Args: { p_dados: Json }; Returns: string }
      clinica_exame_modelos: { Args: Record<PropertyKey, never>; Returns: Json }
      clinica_exame_modelos_iniciais: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      clinica_exame_offline: {
        Args: { p_acao: string; p_chave: string; p_dados: Json }
        Returns: Json
      }
      clinica_exame_referencia_salvar: {
        Args: {
          p_campo_id: string
          p_especie: string
          p_maximo: number
          p_minimo: number
        }
        Returns: undefined
      }
      clinica_exame_salvar: {
        Args: { p_dados: Json; p_id: string }
        Returns: Json
      }
      clinica_exames_do_pet: { Args: { p_pet_id: string }; Returns: Json }
      clinica_execucao_registrar: {
        Args: { p_id: string; p_obs?: string; p_situacao: string }
        Returns: undefined
      }
      clinica_execucoes_mapa: { Args: { p_horas?: number }; Returns: Json }
      clinica_fila_aguardando_agora: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_fila_buscar_paciente: { Args: { p_busca: string }; Returns: Json }
      clinica_fila_entrada: { Args: { p_dados: Json }; Returns: Json }
      clinica_fila_gravidade: {
        Args: { p_gravidade: string; p_id: string }
        Returns: Json
      }
      clinica_fila_listar: { Args: { p_data?: string }; Returns: Json }
      clinica_fila_situacao: {
        Args: { p_id: string; p_para: string }
        Returns: Json
      }
      clinica_historico: { Args: { p_pet_id: string }; Returns: Json }
      clinica_importar_pdf: {
        Args: { p_chave: string; p_dados: Json; p_pet_id: string }
        Returns: Json
      }
      clinica_importar_pdf_arquivo: {
        Args: { p_chave: string; p_dados: Json; p_pet_id: string }
        Returns: Json
      }
      clinica_internacao_admitir: {
        Args: { p_dados: Json; p_pet_id: string }
        Returns: string
      }
      clinica_internacao_box_trocar: {
        Args: { p_box_id: string; p_id: string }
        Returns: undefined
      }
      clinica_internacao_catalogo: { Args: { p_busca: string }; Returns: Json }
      clinica_internacao_cobranca: { Args: { p_id: string }; Returns: Json }
      clinica_internacao_cobrar: {
        Args: { p_chave?: string; p_id: string; p_pedido_id?: string }
        Returns: Json
      }
      clinica_internacao_encerrar: {
        Args: {
          p_id: string
          p_quando?: string
          p_texto: string
          p_tipo: string
        }
        Returns: undefined
      }
      clinica_internacao_item_cancelar: {
        Args: { p_item_id: string; p_motivo: string }
        Returns: undefined
      }
      clinica_internacao_item_lancar: {
        Args: { p_dados: Json; p_id: string }
        Returns: string
      }
      clinica_internacao_obter: { Args: { p_id: string }; Returns: Json }
      clinica_internacao_ocorrencia: {
        Args: { p_id: string; p_texto: string; p_tipo: string }
        Returns: string
      }
      clinica_internacao_pesagem: {
        Args: { p_id: string; p_peso_kg: number }
        Returns: string
      }
      clinica_internacao_prescrever: {
        Args: { p_dados: Json; p_id: string }
        Returns: string
      }
      clinica_internacao_relato: {
        Args: { p_id: string; p_texto: string }
        Returns: string
      }
      clinica_internacoes: {
        Args: { p_pet_id?: string; p_situacao?: string }
        Returns: Json
      }
      clinica_internacoes_a_cobrar: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_liberada: { Args: Record<PropertyKey, never>; Returns: boolean }
      clinica_lotes_vacina: { Args: { p_catalogo_id: string }; Returns: Json }
      clinica_meu_veterinario: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      clinica_pacientes: { Args: { p_busca: string }; Returns: Json }
      clinica_pacientes_atendidos: {
        Args: { p_pagina?: number }
        Returns: Json
      }
      clinica_painel: { Args: { p_ate: string; p_de: string }; Returns: Json }
      clinica_painel_pacientes: {
        Args: {
          p_ate: string
          p_busca?: string
          p_de: string
          p_pagina?: number
        }
        Returns: Json
      }
      clinica_pendencia_baixar: {
        Args: { p_dados: Json; p_id: string }
        Returns: string
      }
      clinica_pet_alergias: {
        Args: { p_alergias: string; p_pet_id: string }
        Returns: undefined
      }
      clinica_pet_castrado_definir: {
        Args: { p_atendimento_id: string; p_castrado: boolean }
        Returns: Json
      }
      clinica_pet_obito: {
        Args: { p_data?: string; p_obito: boolean; p_pet_id: string }
        Returns: undefined
      }
      clinica_plantao: { Args: Record<PropertyKey, never>; Returns: Json }
      clinica_portal_acessos: { Args: { p_cliente_id?: string }; Returns: Json }
      clinica_portal_convite_criar: {
        Args: { p_cliente_id: string }
        Returns: Json
      }
      clinica_portal_convite_revogar: {
        Args: { p_id: string }
        Returns: undefined
      }
      clinica_portal_itens_do_pet: { Args: { p_pet_id: string }; Returns: Json }
      clinica_portal_liberar: {
        Args: { p_ref_id: string; p_tipo: string }
        Returns: string
      }
      clinica_portal_retirar: {
        Args: { p_ref_id: string; p_tipo: string }
        Returns: undefined
      }
      clinica_portal_vinculo_revogar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      clinica_preferencias_ficha_salvar: {
        Args: { p_proxima_consulta: boolean; p_secoes_ocultas: string[] }
        Returns: undefined
      }
      clinica_preferencias_ler: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_preferencias_salvar: {
        Args: { p_importacao_exame: string }
        Returns: undefined
      }
      clinica_prescricao_suspender: {
        Args: { p_motivo: string; p_prescricao_id: string }
        Returns: undefined
      }
      clinica_proxima_consulta_agendar: {
        Args: { p_chave: string; p_dados: Json }
        Returns: Json
      }
      clinica_proxima_consulta_opcoes: {
        Args: { p_pet_id: string }
        Returns: Json
      }
      clinica_receita_assinada_registrar: {
        Args: { p_caminho: string; p_documento: string; p_nome: string }
        Returns: undefined
      }
      clinica_receita_modelo_excluir: {
        Args: { p_id: string }
        Returns: undefined
      }
      clinica_receita_modelo_salvar: {
        Args: { p_itens: Json; p_orientacoes?: string; p_titulo: string }
        Returns: string
      }
      clinica_receita_modelos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_receita_sequencia: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_receita_sequencia_definir: {
        Args: { p_proximo: number }
        Returns: Json
      }
      clinica_receitas: {
        Args: { p_ate: string; p_de: string; p_pet_id?: string }
        Returns: Json
      }
      clinica_receitas_assinadas: {
        Args: { p_documentos: string[] }
        Returns: {
          caminho: string
          created_at: string
          documento_id: string
          nome_arquivo: string
        }[]
      }
      clinica_reforcos_pendentes: {
        Args: { p_atraso?: number; p_janela?: number }
        Returns: Json
      }
      clinica_registro_mapa_salvar: {
        Args: { p_registro: string }
        Returns: undefined
      }
      clinica_servicos_consulta: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_sinais_internacao: {
        Args: { p_internacao_id: string }
        Returns: Json
      }
      clinica_sinais_parametro_salvar: {
        Args: { p_dados: Json }
        Returns: string
      }
      clinica_sinais_parametros: { Args: { p_todos?: boolean }; Returns: Json }
      clinica_sinal_corrigir: {
        Args: { p_dados: Json; p_id: string }
        Returns: string
      }
      clinica_sinal_registrar: {
        Args: { p_dados: Json; p_internacao_id: string }
        Returns: string
      }
      clinica_turno_ciente: { Args: { p_turno_id: string }; Returns: undefined }
      clinica_turno_registrar: {
        Args: { p_dados: Json; p_internacao_id: string }
        Returns: string
      }
      clinica_turnos_internacao: {
        Args: { p_internacao_id: string }
        Returns: Json
      }
      clinica_vacina_aplicar: {
        Args: { p_agendamento_id: string; p_dados: Json }
        Returns: Json
      }
      clinica_vacina_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      clinica_vacina_catalogo_salvar: {
        Args: { p_dados: Json }
        Returns: string
      }
      clinica_vacina_offline: {
        Args: { p_acao: string; p_chave: string; p_dados: Json }
        Returns: Json
      }
      clinica_vacina_produtos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_vacina_registrar_externa: {
        Args: { p_dados: Json; p_pet_id: string }
        Returns: Json
      }
      clinica_vacinas_catalogo: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clinica_vacinas_painel: { Args: { p_janela?: number }; Returns: Json }
      clinica_visao_veterinarios: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      clinica_visita_preparar: { Args: { p_dias?: number }; Returns: Json }
      clinica_visita_registrar: {
        Args: { p_chave: string; p_dados: Json }
        Returns: Json
      }
      clinica_wa_automatico_salvar: {
        Args: { p_reforco: boolean; p_retorno: boolean }
        Returns: undefined
      }
      clinica_wa_enfileirar: {
        Args: { p_referencia: string; p_tipo: string }
        Returns: string
      }
      clinica_wa_horario_salvar: {
        Args: { p_minutos: number }
        Returns: undefined
      }
      clinica_wa_mensagem_cancelar: {
        Args: { p_id: string }
        Returns: undefined
      }
      clinica_wa_mensagem_reenviar: {
        Args: { p_id: string }
        Returns: undefined
      }
      clinica_wa_regras_salvar: {
        Args: {
          p_reforco: boolean
          p_reforco_antes: number
          p_reforco_atraso: number
          p_retorno: boolean
          p_retorno_antes: number
        }
        Returns: undefined
      }
      clinica_wa_teste_status: {
        Args: { p_id_externo: string; p_instancia: string; p_status: string }
        Returns: undefined
      }
      cobranca_cancelar: { Args: { p_cobranca_id: string }; Returns: undefined }
      cobranca_config_gerar_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      cobranca_config_obter: {
        Args: Record<PropertyKey, never>
        Returns: {
          ambiente: string
          api_key_configurada: boolean
          ativo: boolean
          provedor: string
          webhook_configurado: boolean
        }[]
      }
      cobranca_config_salvar: {
        Args: { p_ambiente: string; p_api_key?: string; p_ativo?: boolean }
        Returns: undefined
      }
      cobranca_evento: {
        Args: {
          p_data?: string
          p_evento: string
          p_provedor: string
          p_provedor_id: string
          p_tenant: string
          p_valor?: number
        }
        Returns: string
      }
      cobranca_registrar: {
        Args: {
          p_codigo_barras?: string
          p_conta_id: string
          p_linha_digitavel?: string
          p_pix_copia_cola?: string
          p_provedor: string
          p_provedor_id: string
          p_tipo: string
          p_url_boleto?: string
          p_vencimento: string
        }
        Returns: string
      }
      cobranca_tenant_do_token: { Args: { p_token: string }; Returns: string }
      comissionar_pedido_id: { Args: { p_pedido_id: string }; Returns: boolean }
      compra_aplicar_cotacao: {
        Args: { p_cotacao_id: string }
        Returns: undefined
      }
      compra_avancar_status: {
        Args: {
          p_compra_id: string
          p_observacao?: string
          p_situacao: Database["public"]["Enums"]["compra_situacao"]
        }
        Returns: undefined
      }
      compra_criar_de_sugestao: {
        Args: {
          p_deposito_id: string
          p_fornecedor_id: string
          p_itens: Json
          p_observacao?: string
        }
        Returns: string
      }
      compra_devolucao_registrar: {
        Args: {
          p_abater_pagar?: boolean
          p_compra_id: string
          p_itens: Json
          p_modo?: string
          p_motivo?: string
        }
        Returns: string
      }
      compra_dividir_por_cotacao: {
        Args: { p_compra_id: string }
        Returns: Json
      }
      compra_escolher_cotacao: {
        Args: { p_cotacao_id: string }
        Returns: undefined
      }
      compra_vincular_nota: {
        Args: { p_nota_compra_id: string; p_pedido_id: string }
        Returns: Json
      }
      compra_xml_anexar: {
        Args: { p_compra_id: string; p_xml: string }
        Returns: undefined
      }
      conferencia_salvar: {
        Args: { p_itens: Json; p_pedido_id: string }
        Returns: number
      }
      consumir_autorizacao: {
        Args: { p_acao: string; p_id: string }
        Returns: string
      }
      conta_pagar_parcelar: {
        Args: {
          p_categoria?: string
          p_categoria_id?: string
          p_descricao: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_fornecedor_id?: string
          p_observacoes?: string
          p_parcelas: number
          p_primeiro_vencimento: string
          p_valor: number
        }
        Returns: string[]
      }
      conta_receber_parcelar: {
        Args: {
          p_categoria_id?: string
          p_cliente_id?: string
          p_descricao: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_observacoes?: string
          p_parcelas: number
          p_primeiro_vencimento: string
          p_valor: number
        }
        Returns: string[]
      }
      contabil_entrada_xml: { Args: { p_compra_id: string }; Returns: string }
      contabil_entradas: {
        Args: { p_empresa_id: string; p_mes: string }
        Returns: {
          chave: string
          data: string
          documento: string
          id: string
          numero: string
          parte: string
          sem_empresa: boolean
          serie: string
          situacao: string
          tem_xml: boolean
          valor: number
        }[]
      }
      contabil_sem_entrada: {
        Args: { p_empresa_id: string; p_mes: string }
        Returns: {
          ambiente: string
          chave: string
          data: string
          documento: string
          numero: string
          parte: string
          serie: string
          situacao: string
          tem_xml: boolean
          valor: number
        }[]
      }
      contabil_sem_entrada_xml: {
        Args: { p_ambiente: string; p_chave: string; p_empresa_id: string }
        Returns: string
      }
      contador_acessos_listar: {
        Args: Record<PropertyKey, never>
        Returns: {
          concedido_em: string
          email: string
          empresa_id: string
          empresa_nome: string
          id: string
          nome: string
          pode_editar_tributos: boolean
          revogado_em: string
          user_id: string
        }[]
      }
      contador_conceder: {
        Args: { p_edita_tributos?: boolean; p_empresa: string; p_user: string }
        Returns: string
      }
      contador_edita_tributos: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      contador_empresa_id: { Args: Record<PropertyKey, never>; Returns: string }
      contador_meu_acesso: {
        Args: Record<PropertyKey, never>
        Returns: {
          cnpj: string
          concedido_em: string
          empresa_id: string
          empresa_nome: string
          pode_editar_tributos: boolean
        }[]
      }
      contador_revogar: { Args: { p_user: string }; Returns: undefined }
      contato_enviar: {
        Args: {
          p_aberto_em?: string
          p_email?: string
          p_ip?: string
          p_mensagem?: string
          p_nome: string
          p_plano?: string
          p_site?: string
          p_whatsapp?: string
        }
        Returns: boolean
      }
      converter_orcamento_em_pedido: {
        Args: { p_deposito_id: string; p_orcamento_id: string }
        Returns: string
      }
      converter_orcamentos_em_pedido: {
        Args: { p_deposito_id: string; p_orcamento_ids: string[] }
        Returns: string
      }
      cotacao_registrar_itens: {
        Args: {
          p_condicao_pagamento?: string
          p_cotacao_id: string
          p_itens: Json
          p_observacao?: string
          p_prazo_entrega_dias?: number
        }
        Returns: number
      }
      criar_pedido_direto: {
        Args: {
          p_autorizacao?: string
          p_cliente_id: string
          p_condicao_pagamento?: string
          p_deposito_id: string
          p_desconto?: number
          p_frete?: number
          p_itens: Json
          p_obra_id?: string
          p_observacoes?: string
          p_previsao_entrega?: string
          p_profissional_id?: string
          p_rascunho?: boolean
          p_vendedor_id?: string
        }
        Returns: string
      }
      current_motorista_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      dashboard_personalizado_obter: {
        Args: { p_painel: string }
        Returns: Json
      }
      dashboard_personalizado_restaurar: {
        Args: { p_painel: string }
        Returns: undefined
      }
      dashboard_personalizado_salvar: {
        Args: { p_config: Json; p_painel: string }
        Returns: string
      }
      decidir_autorizacao_credito: {
        Args: { p_aprovar: boolean; p_id: string; p_observacao?: string }
        Returns: undefined
      }
      desconto_limite_itens: { Args: { p_itens: Json }; Returns: number }
      devolucao_registrar: {
        Args: {
          p_abater_receber?: boolean
          p_deposito_id?: string
          p_itens: Json
          p_modo?: string
          p_motivo?: string
          p_pedido_id: string
        }
        Returns: string
      }
      eh_contador_restrito: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      eh_motorista_restrito: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      eh_profissional_restrito: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      eh_saas_operador: { Args: Record<PropertyKey, never>; Returns: boolean }
      eh_salao_restrito: { Args: Record<PropertyKey, never>; Returns: boolean }
      empresa_por_slug: {
        Args: { p_slug: string }
        Returns: {
          cor_primaria: string
          logo_path: string
          nome: string
        }[]
      }
      empresa_salvar: { Args: { p_dados: Json }; Returns: string }
      empresa_zerar_dados: {
        Args: { _confirmacao: string; _modo: string }
        Returns: Json
      }
      entrega_agendar: {
        Args: {
          p_endereco?: string
          p_entrega_id: string
          p_motivo?: string
          p_previsao: string
          p_responsavel?: string
        }
        Returns: undefined
      }
      entrega_concluir: {
        Args: {
          p_assinatura?: string
          p_documento?: string
          p_entrega_id: string
          p_foto_url?: string
          p_itens?: Json
          p_latitude?: number
          p_longitude?: number
          p_observacao?: string
          p_recebedor: string
        }
        Returns: undefined
      }
      entrega_iniciar_rota: {
        Args: { p_entrega_id: string }
        Returns: undefined
      }
      entrega_insucesso: {
        Args: { p_entrega_id: string; p_motivo: string; p_observacao?: string }
        Returns: undefined
      }
      erro_app_registrar: {
        Args: {
          p_impressao: string
          p_mensagem: string
          p_navegador: string
          p_origem: string
          p_rota: string
          p_stack: string
          p_tenant: string
        }
        Returns: undefined
      }
      erros_app_limpar: { Args: Record<PropertyKey, never>; Returns: number }
      estoque_grade_ajustar: {
        Args: { p_deposito_id: string; p_grade: Json; p_produto_id: string }
        Returns: undefined
      }
      estoque_grade_mover_pedido: {
        Args: { p_pp_id: string; p_sinal: number }
        Returns: undefined
      }
      estoque_lote_lancar: {
        Args: {
          p_calibre: string
          p_deposito_id: string
          p_documento?: string
          p_lote: string
          p_motivo?: string
          p_produto_id: string
          p_quantidade: number
          p_tipo: string
          p_tonalidade: string
          p_validade?: string
        }
        Returns: string
      }
      eventos_pendentes: {
        Args: Record<PropertyKey, never>
        Returns: {
          erro: string
          event_id: string
          id: string
          provedor: string
          recebido_em: string
          status: string
          tentativas: number
        }[]
      }
      exige_contador_tributos: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      exige_desconto_autorizado: {
        Args: { p_autorizacao: string; p_desconto_total: number; p_itens: Json }
        Returns: string
      }
      exige_entrega_propria: {
        Args: { p_entrega_id: string }
        Returns: undefined
      }
      exige_nao_contador: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      exige_nao_salao: { Args: Record<PropertyKey, never>; Returns: undefined }
      exige_papel: { Args: { p_papeis: string[] }; Returns: undefined }
      fechar_caixa: {
        Args: {
          p_caixa_id: string
          p_observacao?: string
          p_valor_informado: number
        }
        Returns: number
      }
      filial_extra_criar: {
        Args: {
          p_bairro?: string
          p_cidade?: string
          p_cnpj?: string
          p_codigo?: string
          p_endereco?: string
          p_estado?: string
          p_inscricao_estadual?: string
          p_nome: string
          p_numero?: string
          p_telefone?: string
        }
        Returns: string
      }
      filial_irrestrita: { Args: Record<PropertyKey, never>; Returns: boolean }
      financeiro_arquivo_permitido: {
        Args: { p_escrita?: boolean; p_nome: string }
        Returns: boolean
      }
      financeiro_baixar_lote: {
        Args: {
          p_banco_id?: string
          p_caixa_id?: string
          p_chave: string
          p_data: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_itens: Json
          p_observacao?: string
          p_tipo: string
        }
        Returns: string[]
      }
      financeiro_categoria_salvar: {
        Args: {
          p_ativa?: boolean
          p_grupo: string
          p_id: string
          p_nome: string
          p_tipo: string
        }
        Returns: string
      }
      financeiro_categorias_importar_texto: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      financeiro_categorias_padrao: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      financeiro_dre: {
        Args: { p_ate: string; p_de: string; p_filial_id?: string }
        Returns: {
          categoria: string
          categoria_id: string
          secao: string
          valor: number
        }[]
      }
      financeiro_recorrencia_criar: {
        Args: {
          p_categoria_id?: string
          p_chave: string
          p_descricao: string
          p_fim?: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_pessoa_id?: string
          p_primeiro: string
          p_tipo: string
          p_valor: number
        }
        Returns: string
      }
      financeiro_recorrencia_situacao: {
        Args: { p_ativa: boolean; p_id: string }
        Returns: undefined
      }
      financeiro_recorrencias_gerar: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fiscal_base_aplicar: {
        Args: { p_fonte: string; p_linhas: Json; p_operador: string }
        Returns: Json
      }
      fiscal_base_encerrar: {
        Args: { p_fim: string; p_regra_id: string }
        Returns: string
      }
      fiscal_base_listar: {
        Args: {
          p_apenas_vigentes?: boolean
          p_busca?: string
          p_limite?: number
          p_pagina?: number
        }
        Returns: Json
      }
      fiscal_base_publicar: {
        Args: {
          p_confirmar?: boolean
          p_fonte: string
          p_linhas: Json
          p_operador?: string
        }
        Returns: Json
      }
      fiscal_empresa_globais: {
        Args: {
          p_apenas_vigentes?: boolean
          p_busca?: string
          p_limite?: number
          p_pagina?: number
        }
        Returns: Json
      }
      fiscal_empresa_minhas: {
        Args: {
          p_apenas_vigentes?: boolean
          p_busca?: string
          p_limite?: number
          p_pagina?: number
        }
        Returns: Json
      }
      fiscal_empresa_ocultar: {
        Args: { p_motivo: string; p_regra_id: string }
        Returns: undefined
      }
      fiscal_empresa_perfis: { Args: Record<PropertyKey, never>; Returns: Json }
      fiscal_empresa_reexibir: {
        Args: { p_regra_id: string }
        Returns: undefined
      }
      fiscal_empresa_regra_encerrar: {
        Args: { p_fim: string; p_regra_id: string }
        Returns: string
      }
      fiscal_empresa_regra_salvar: { Args: { p_dados: Json }; Returns: Json }
      fiscal_sugerir: {
        Args: {
          p_cest?: string
          p_data?: string
          p_ncm: string
          p_operacao?: string
          p_regime?: string
          p_uf_destino?: string
        }
        Returns: Json
      }
      fiscal_sugerir_lote: { Args: { p_itens: Json }; Returns: Json }
      frente_abrir_caixa: {
        Args: { p_filial_id: string; p_valor_abertura?: number }
        Returns: string
      }
      frente_caixa_atual: { Args: Record<PropertyKey, never>; Returns: string }
      frente_cancelar_venda: {
        Args: { p_autorizacao: string; p_motivo: string; p_pedido_id: string }
        Returns: undefined
      }
      frente_movimento: {
        Args: {
          p_autorizacao?: string
          p_descricao: string
          p_tipo: Database["public"]["Enums"]["caixa_mov_tipo"]
          p_valor: number
        }
        Returns: string
      }
      frente_registrar_tef: {
        Args: {
          p_autorizacao: string
          p_bandeira: string
          p_credenciadora: string
          p_nsu: string
          p_pedido_id: string
        }
        Returns: undefined
      }
      frente_venda: {
        Args: {
          p_autorizacao?: string
          p_chave?: string
          p_cliente_id?: string
          p_deposito_id: string
          p_desconto?: number
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_itens: Json
          p_parcelas?: number
          p_primeiro_vencimento?: string
        }
        Returns: string
      }
      frente_venda_existente: { Args: { p_chave: string }; Returns: Json }
      frente_venda_offline: {
        Args: {
          p_autorizacao?: string
          p_caixa_id: string
          p_chave: string
          p_cliente_id?: string
          p_deposito_id: string
          p_desconto?: number
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_itens: Json
          p_parcelas?: number
          p_primeiro_vencimento?: string
        }
        Returns: string
      }
      gerar_comissoes: { Args: Record<PropertyKey, never>; Returns: number }
      gerar_compra_estoque_minimo: {
        Args: { p_deposito_id: string }
        Returns: string
      }
      gerar_contas_receber: {
        Args: {
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_parcelas?: number
          p_pedido_id: string
          p_primeiro_vencimento?: string
        }
        Returns: number
      }
      gerar_contas_receber_interno: {
        Args: {
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_parcelas?: number
          p_pedido_id: string
          p_primeiro_vencimento?: string
        }
        Returns: number
      }
      gerar_nfe: {
        Args: { p_natureza?: string; p_pedido_id: string }
        Returns: string
      }
      gerar_nfe_agrupada: {
        Args: { p_natureza?: string; p_pedido_ids: string[] }
        Returns: string
      }
      gerar_premiacoes: { Args: Record<PropertyKey, never>; Returns: number }
      granel_abrir_saco: {
        Args: {
          p_deposito_id: string
          p_saco_produto_id: string
          p_sacos?: number
        }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hotelaria_liberada: { Args: Record<PropertyKey, never>; Returns: boolean }
      hs_auditoria_noturna: {
        Args: { p_data?: string; p_filial: string }
        Returns: Json
      }
      hs_bloqueio_remover: { Args: { p_id: string }; Returns: undefined }
      hs_checkin: {
        Args: { p_acompanhantes?: string[]; p_reserva_uh: string }
        Returns: Json
      }
      hs_checkout: {
        Args: { p_caixa?: string; p_pagamentos?: Json; p_reserva_uh: string }
        Returns: Json
      }
      hs_checkout_previa: { Args: { p_reserva_uh: string }; Returns: Json }
      hs_config_salvar: {
        Args: { p_dados: Json; p_filial: string }
        Returns: string
      }
      hs_cotar: {
        Args: {
          p_adultos?: number
          p_criancas?: number
          p_entrada: string
          p_filial: string
          p_saida: string
          p_tipo: string
        }
        Returns: Json
      }
      hs_disponibilidade: {
        Args: {
          p_adultos?: number
          p_criancas?: number
          p_entrada: string
          p_filial: string
          p_saida: string
        }
        Returns: Json
      }
      hs_estadia_encurtar: {
        Args: { p_nova_saida: string; p_reserva_uh: string }
        Returns: Json
      }
      hs_estadia_estender: {
        Args: {
          p_nova_saida: string
          p_reserva_uh: string
          p_valor_novas_noites?: number
        }
        Returns: Json
      }
      hs_estadia_trocar_uh: {
        Args: {
          p_manter_preco?: boolean
          p_motivo: string
          p_nova_uh: string
          p_reserva_uh: string
        }
        Returns: Json
      }
      hs_folio_abrir: {
        Args: { p_reserva: string; p_titulo: string }
        Returns: string
      }
      hs_folio_principal: { Args: { p_reserva: string }; Returns: string }
      hs_folio_resumo: { Args: { p_folio: string }; Returns: Json }
      hs_folio_saldo: { Args: { p_folio: string }; Returns: number }
      hs_hospede_salvar: { Args: { p_dados: Json }; Returns: string }
      hs_lancamento_estornar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      hs_lancamento_transferir: {
        Args: { p_folio_destino: string; p_ids: string[] }
        Returns: number
      }
      hs_lancar: { Args: { p_dados: Json; p_folio: string }; Returns: string }
      hs_mapa: {
        Args: { p_ate: string; p_de: string; p_filial: string }
        Returns: Json
      }
      hs_pagamento_registrar: {
        Args: {
          p_caixa: string
          p_chave?: string
          p_folio: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_tipo?: string
          p_valor: number
        }
        Returns: Json
      }
      hs_painel_dia: {
        Args: { p_data?: string; p_filial: string }
        Returns: Json
      }
      hs_reserva_alterar: {
        Args: { p_dados: Json; p_id: string }
        Returns: undefined
      }
      hs_reserva_cancelar: {
        Args: {
          p_caixa?: string
          p_devolver_sinal?: boolean
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_id: string
          p_motivo: string
        }
        Returns: Json
      }
      hs_reserva_confirmar: { Args: { p_id: string }; Returns: undefined }
      hs_reserva_criar: {
        Args: { p_chave?: string; p_dados: Json }
        Returns: Json
      }
      hs_reserva_hospede_adicionar: {
        Args: { p_hospede: string; p_reserva_uh: string }
        Returns: undefined
      }
      hs_reserva_hospede_remover: {
        Args: { p_hospede: string; p_reserva_uh: string }
        Returns: undefined
      }
      hs_reserva_no_show: {
        Args: {
          p_caixa?: string
          p_cobrar_diaria?: boolean
          p_devolver_sinal?: boolean
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_reserva_uh: string
        }
        Returns: Json
      }
      hs_reserva_resumo: { Args: { p_reserva: string }; Returns: Json }
      hs_reserva_uh_alterar: {
        Args: { p_dados: Json; p_reserva_uh: string }
        Returns: Json
      }
      hs_reserva_uh_atribuir: {
        Args: { p_manter_preco?: boolean; p_reserva_uh: string; p_uh: string }
        Returns: Json
      }
      hs_reserva_uh_cancelar: {
        Args: {
          p_caixa?: string
          p_devolver_sinal?: boolean
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_motivo: string
          p_reserva_uh: string
        }
        Returns: Json
      }
      hs_tarifa_remover: { Args: { p_id: string }; Returns: undefined }
      hs_tarifa_salvar: { Args: { p_dados: Json }; Returns: string }
      hs_tipo_uh_salvar: { Args: { p_dados: Json }; Returns: string }
      hs_uh_interditar: {
        Args: { p_ate: string; p_de: string; p_motivo: string; p_uh: string }
        Returns: string
      }
      hs_uh_salvar: { Args: { p_dados: Json }; Returns: string }
      hs_uh_situacao: {
        Args: { p_para: string; p_uh: string }
        Returns: undefined
      }
      hs_uhs_livres: {
        Args: {
          p_entrada: string
          p_filial: string
          p_saida: string
          p_tipo?: string
        }
        Returns: Json
      }
      icms_uf_destino_salvar: {
        Args: {
          p_aliquota_interna: number
          p_fcp: number
          p_metodo: string
          p_uf: string
        }
        Returns: undefined
      }
      importar_clientes: {
        Args: {
          p_arquivo?: string
          p_atualizar?: boolean
          p_linhas: Json
          p_simular?: boolean
        }
        Returns: Json
      }
      importar_nfe_entrada: {
        Args: {
          p_deposito_id: string
          p_fornecedor: Json
          p_gerar_conta?: boolean
          p_itens: Json
          p_nota: Json
          p_parcelas?: number
          p_vencimento?: string
        }
        Returns: Json
      }
      importar_produtos: {
        Args: {
          p_arquivo?: string
          p_atualizar?: boolean
          p_linhas: Json
          p_simular?: boolean
        }
        Returns: Json
      }
      importar_saldos: {
        Args: { p_arquivo?: string; p_linhas: Json; p_simular?: boolean }
        Returns: Json
      }
      inventario_abrir: {
        Args: { p_deposito_id: string; p_descricao?: string }
        Returns: string
      }
      inventario_aplicar: { Args: { p_inventario_id: string }; Returns: number }
      inventario_cancelar: {
        Args: { p_inventario_id: string; p_motivo?: string }
        Returns: undefined
      }
      inventario_contar: {
        Args: { p_contada: number; p_item_id: string; p_observacao?: string }
        Returns: undefined
      }
      lava_rapido_liberado: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      link_acesso_registrar: {
        Args: { p_slug: string; p_user: string }
        Returns: undefined
      }
      locacao_aprovar: { Args: { p_locacao_id: string }; Returns: undefined }
      locacao_balcao_registrar: {
        Args: {
          p_caixa_id?: string
          p_caucao?: number
          p_cliente_id: string
          p_dias?: number
          p_entregar?: boolean
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_gerar_nfse?: boolean
          p_inicio?: string
          p_itens: Json
          p_obra_id?: string
          p_observacoes?: string
          p_parcelas?: number
          p_vencimento?: string
        }
        Returns: Json
      }
      locacao_devolver: {
        Args: {
          p_data?: string
          p_locacao_id: string
          p_multa?: number
          p_observacao?: string
        }
        Returns: number
      }
      locacao_devolver_vistoriada: {
        Args: {
          p_caixa_id?: string
          p_data?: string
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_locacao_id: string
          p_observacao?: string
          p_parcelas?: number
          p_vencimento?: string
          p_vistorias?: Json
        }
        Returns: Json
      }
      locacao_entregar: {
        Args: { p_data?: string; p_locacao_id: string }
        Returns: undefined
      }
      locacao_faturar: {
        Args: {
          p_caixa_id?: string
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_locacao_id: string
          p_parcelas?: number
          p_primeiro_vencimento?: string
        }
        Returns: string
      }
      locacao_gerar_nfe: { Args: { p_locacao_id: string }; Returns: string }
      locacao_gerar_nfse: { Args: { p_locacao_id: string }; Returns: string }
      locacao_manutencao_registrar: { Args: { p_dados: Json }; Returns: Json }
      locacao_manutencao_situacao: {
        Args: { p_equipamento_id?: string }
        Returns: Json
      }
      locacao_plano_salvar: { Args: { p_dados: Json }; Returns: string }
      login_propaganda_registrar: {
        Args: { p_id: string; p_tipo: string; p_visitante: string }
        Returns: boolean
      }
      login_propaganda_totais: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          cliques: number
          exibicoes: number
          propaganda_id: string
        }[]
      }
      lr_agenda_chegada: { Args: { p_id: string }; Returns: Json }
      lr_agenda_config_salvar: {
        Args: {
          p_conflito_box: boolean
          p_conflito_lavador: boolean
          p_exigir_recurso: boolean
        }
        Returns: undefined
      }
      lr_agenda_remarcar: {
        Args: {
          p_box: string
          p_fim: string
          p_id: string
          p_inicio: string
          p_lavador_id: string
        }
        Returns: undefined
      }
      lr_agenda_situacao: {
        Args: { p_id: string; p_motivo?: string; p_para: string }
        Returns: undefined
      }
      lr_agendar: { Args: { p_dados: Json }; Returns: string }
      lr_assinatura_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      lr_avaria_registrar: {
        Args: {
          p_descricao?: string
          p_local: string
          p_ordem_id: string
          p_tipo: string
        }
        Returns: string
      }
      lr_avaria_remover: { Args: { p_id: string }; Returns: undefined }
      lr_checklist_concluir: {
        Args: { p_ordem_id: string; p_sem_avarias: boolean }
        Returns: undefined
      }
      lr_cobertura_previa: {
        Args: { p_servicos: Json; p_veiculo_id: string }
        Returns: Json
      }
      lr_comissao_aprovar: { Args: { p_id: string }; Returns: undefined }
      lr_comissao_pagar: {
        Args: { p_forma?: string; p_id: string }
        Returns: undefined
      }
      lr_config_salvar: {
        Args: { p_checklist_obrigatorio: boolean }
        Returns: undefined
      }
      lr_contato_registrar: {
        Args: { p_canal?: string; p_referencia: string; p_tipo: string }
        Returns: undefined
      }
      lr_fidelidade_cliente: { Args: { p_cliente_id: string }; Returns: Json }
      lr_fidelidade_salvar: {
        Args: { p_ativo: boolean; p_lavagens: number; p_servico_id: string }
        Returns: undefined
      }
      lr_foto_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      lr_foto_confirmar: { Args: { p_id: string }; Returns: undefined }
      lr_foto_preparar: {
        Args: {
          p_avaria_id?: string
          p_mime: string
          p_momento: string
          p_nome_arquivo: string
          p_ordem_id: string
          p_tamanho: number
        }
        Returns: Json
      }
      lr_fotos_contagem: { Args: { p_ordens: string[] }; Returns: Json }
      lr_fotos_da_ordem: { Args: { p_ordem_id: string }; Returns: Json }
      lr_insumo_baixa_refazer: { Args: { p_id: string }; Returns: undefined }
      lr_insumo_config_salvar: {
        Args: { p_ativo?: boolean; p_deposito_id: string }
        Returns: undefined
      }
      lr_lavador_salvar: { Args: { p_dados: Json }; Returns: string }
      lr_mensagem_modelo_salvar: {
        Args: { p_texto: string; p_tipo: string }
        Returns: undefined
      }
      lr_mensagens_pendentes: {
        Args: { p_janela?: number; p_tipo: string }
        Returns: Json
      }
      lr_ordem_atribuir: {
        Args: { p_box?: string; p_id: string; p_lavador_id: string }
        Returns: undefined
      }
      lr_ordem_criar: { Args: { p_dados: Json }; Returns: string }
      lr_ordem_retirar: {
        Args: { p_chave?: string; p_ordem_id: string; p_pedido_id?: string }
        Returns: Json
      }
      lr_ordem_situacao: {
        Args: { p_id: string; p_motivo?: string; p_para: string }
        Returns: undefined
      }
      lr_plano_salvar: { Args: { p_dados: Json }; Returns: string }
      lr_plano_vender: {
        Args: {
          p_chave?: string
          p_pedido_id?: string
          p_plano_id: string
          p_veiculo_id: string
        }
        Returns: Json
      }
      lr_preco_remover: { Args: { p_preco_id: string }; Returns: undefined }
      lr_preco_salvar: {
        Args: { p_preco: number; p_servico_id: string; p_tipo: string }
        Returns: string
      }
      lr_servico_insumo_remover: { Args: { p_id: string }; Returns: undefined }
      lr_servico_insumo_salvar: {
        Args: {
          p_produto_id: string
          p_quantidade: number
          p_servico_id: string
        }
        Returns: string
      }
      lr_servico_salvar: { Args: { p_dados: Json }; Returns: string }
      lr_veiculo_salvar: { Args: { p_dados: Json }; Returns: string }
      manufatura_liberada: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      menu_personalizado_obter: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      menu_personalizado_restaurar: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      menu_personalizado_salvar: { Args: { p_config: Json }; Returns: string }
      mf_bom_ativar: { Args: { p_id: string }; Returns: undefined }
      mf_bom_explodir: {
        Args: { p_bom_id: string; p_qtd?: number }
        Returns: {
          custo_unitario: number
          descricao: string
          insumo_id: string
          quantidade: number
          unidade: string
          valor: number
        }[]
      }
      mf_bom_salvar: { Args: { p_dados: Json }; Returns: string }
      mf_entrega_salvar: { Args: { p_dados: Json }; Returns: string }
      mf_entrega_situacao: {
        Args: { p_id: string; p_situacao: string }
        Returns: undefined
      }
      mf_entregas_agenda: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          cliente: string
          concluida_em: string
          data: string
          descricao: string
          endereco: string
          hora: string
          id: string
          observacoes: string
          ordem_id: string
          ordem_numero: number
          responsavel: string
          situacao: string
          tipo: string
        }[]
      }
      mf_etapa_salvar: { Args: { p_dados: Json }; Returns: string }
      mf_etapas_iniciais: { Args: Record<PropertyKey, never>; Returns: number }
      mf_margem_pedidos: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          cliente: string
          custo_estimado: number
          custo_real: number
          data: string
          numero: number
          ordens: number
          ordens_abertas: number
          pedido_id: string
          receita: number
        }[]
      }
      mf_necessidade: {
        Args: Record<PropertyKey, never>
        Returns: {
          custo_unitario: number
          deposito: string
          deposito_id: string
          descricao: string
          disponivel: number
          em_compra: number
          falta: number
          fornecedor_id: string
          insumo_id: string
          necessario: number
          ordens: string[]
          unidade: string
        }[]
      }
      mf_ordem_apontar: {
        Args: {
          p_boa: number
          p_chave: string
          p_etapa_id?: string
          p_minutos: number
          p_ordem_id: string
          p_refugo: number
        }
        Returns: string
      }
      mf_ordem_cancelar: { Args: { p_id: string }; Returns: undefined }
      mf_ordem_concluir: { Args: { p_id: string }; Returns: undefined }
      mf_ordem_criar: { Args: { p_dados: Json }; Returns: string }
      mf_ordem_etapas_producao: {
        Args: { p_ordem_id: string }
        Returns: {
          id: string
          minutos_apontados: number
          nome: string
          ordem: number
        }[]
      }
      mf_ordem_insumos_producao: {
        Args: { p_ordem_id: string }
        Returns: {
          insumo: string
          quantidade_consumida: number
          quantidade_planejada: number
          unidade: string
        }[]
      }
      mf_ordem_itens_salvar: {
        Args: { p_itens: Json; p_mao_de_obra?: number; p_ordem_id: string }
        Returns: undefined
      }
      mf_ordem_liberar: { Args: { p_id: string }; Returns: undefined }
      mf_ordens_producao: {
        Args: Record<PropertyKey, never>
        Returns: {
          acabamento: string
          descricao: string
          id: string
          medidas: string
          numero: number
          prazo: string
          produto: string
          quantidade_planejada: number
          quantidade_produzida: number
          quantidade_refugo: number
          situacao: string
        }[]
      }
      motorista_enviar_posicao: {
        Args: { p_lat: number; p_lng: number }
        Returns: undefined
      }
      nfce_config_listar: {
        Args: Record<PropertyKey, never>
        Returns: {
          ambiente: string
          certificado_nome: string
          contingencia_ativa: boolean
          csc_configurado: boolean
          csc_id: string
          emissor: string
          filial_id: string
          filial_nome: string
          fiscal_config_id: string
          proximo_numero: number
          serie: number
        }[]
      }
      nfce_config_salvar: {
        Args: {
          p_contingencia?: boolean
          p_csc_id: string
          p_csc_token?: string
          p_fiscal_config_id: string
          p_serie: number
        }
        Returns: undefined
      }
      nfce_criar: {
        Args: { p_cpf?: string; p_pedido_id: string }
        Returns: string
      }
      nfce_criar_comanda: {
        Args: { p_comanda_id: string; p_cpf?: string }
        Returns: string
      }
      nfe_ajuste_gerar: {
        Args: { p_itens: Json; p_motivo: string; p_nfe_id: string }
        Returns: string
      }
      nfe_calcular_impostos: {
        Args: {
          p_aliquota_cofins?: number
          p_aliquota_icms?: number
          p_aliquota_iss?: number
          p_aliquota_pis?: number
          p_aplicar_icms_em_todos?: boolean
          p_nfe_id: string
          p_reducao_base?: number
        }
        Returns: Json
      }
      nfe_calcular_impostos_interno: {
        Args: {
          p_aliquota_cofins?: number
          p_aliquota_icms?: number
          p_aliquota_iss?: number
          p_aliquota_pis?: number
          p_aplicar_icms_em_todos?: boolean
          p_nfe_id: string
          p_reducao_base?: number
        }
        Returns: Json
      }
      nfe_complementar_gerar: {
        Args: { p_itens: Json; p_motivo?: string; p_nfe_id: string }
        Returns: string
      }
      nfe_dist_encerrar: {
        Args: {
          p_ambiente: string
          p_bloqueado_ate: string
          p_cnpj: string
          p_mensagem: string
          p_nsu_recusado?: string
          p_tenant: string
        }
        Returns: undefined
      }
      nfe_dist_gravar: {
        Args: {
          p_ambiente: string
          p_cnpj: string
          p_documentos: Json
          p_max_nsu: string
          p_tenant: string
          p_ult_nsu: string
        }
        Returns: undefined
      }
      nfe_dist_pausar: {
        Args: { p_ambiente: string; p_cnpj: string; p_tenant: string }
        Returns: undefined
      }
      nfe_dist_reservar: {
        Args: { p_ambiente: string; p_cnpj: string; p_tenant: string }
        Returns: {
          bloqueado_ate: string
          nsu_recusado: string
          reservado: boolean
          ult_nsu: string
        }[]
      }
      nfe_dist_reservar_chave: {
        Args: { p_ambiente: string; p_cnpj: string; p_tenant: string }
        Returns: boolean
      }
      nfe_entrada_completar_impostos: {
        Args: { p_compra_id: string; p_itens: Json; p_nota: Json }
        Returns: Json
      }
      nfe_entrada_ja_importada: {
        Args: {
          p_chave?: string
          p_cnpj?: string
          p_numero?: string
          p_serie?: string
        }
        Returns: Json
      }
      nfe_entrada_vincular_cte: {
        Args: { p_compra_id: string; p_cte: Json; p_vencimento?: string }
        Returns: Json
      }
      nfe_painel_emissoes: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      nfe_preencher_destinatario: { Args: { p_nfe_id: string }; Returns: Json }
      onboarding_criar_espaco: { Args: { p_nome: string }; Returns: string }
      operador_definir_permissoes: {
        Args: { p_abrir: boolean; p_user_id: string; p_ver: boolean }
        Returns: undefined
      }
      orcamento_salvar: {
        Args: {
          p_autorizacao?: string
          p_cliente_id: string
          p_condicao?: string
          p_desconto?: number
          p_frete?: number
          p_itens: Json
          p_obra_id?: string
          p_observacoes?: string
          p_prazo?: string
          p_profissional_id?: string
          p_validade?: string
          p_vendedor_id?: string
        }
        Returns: string
      }
      os_item_reconciliar: { Args: { p_item_id: string }; Returns: undefined }
      painel_fiscal_loja: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          cofins: number
          entradas: number
          filial: string
          filial_id: string
          icms: number
          icms_st: number
          impostos: number
          iss: number
          notas: number
          pis: number
          saidas: number
          saldo_estoque: number
          valor_notas: number
        }[]
      }
      pdv_venda: {
        Args: {
          p_cliente_id?: string
          p_deposito_id: string
          p_desconto?: number
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_itens: Json
          p_observacao?: string
          p_parcelas?: number
          p_primeiro_vencimento?: string
        }
        Returns: string
      }
      pdv_venda_com_faixas: {
        Args: {
          p_autorizacao?: string
          p_cliente_id?: string
          p_deposito_id: string
          p_desconto?: number
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_itens: Json
          p_observacao?: string
          p_parcelas?: number
          p_primeiro_vencimento?: string
        }
        Returns: string
      }
      pdv_venda_offline: {
        Args: {
          p_caixa_id?: string
          p_chave: string
          p_cliente_id?: string
          p_deposito_id: string
          p_desconto?: number
          p_forma: Database["public"]["Enums"]["forma_pagamento"]
          p_itens: Json
          p_parcelas?: number
          p_primeiro_vencimento?: string
        }
        Returns: string
      }
      pedido_alterar: {
        Args: {
          p_condicao_pagamento?: string
          p_desconto?: number
          p_frete?: number
          p_itens: Json
          p_motivo: string
          p_observacoes?: string
          p_pedido_id: string
          p_previsao_entrega?: string
        }
        Returns: undefined
      }
      pedido_avancar_status: {
        Args: {
          p_observacao?: string
          p_pedido_id: string
          p_situacao: Database["public"]["Enums"]["pedido_situacao"]
        }
        Returns: undefined
      }
      pedido_avancar_status_interno: {
        Args: {
          p_observacao?: string
          p_pedido_id: string
          p_situacao: Database["public"]["Enums"]["pedido_situacao"]
        }
        Returns: undefined
      }
      pedido_checkout: {
        Args: {
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_observacao?: string
          p_parcelas?: number
          p_pedido_id: string
          p_primeiro_vencimento?: string
          p_valor: number
        }
        Returns: Json
      }
      pedido_confirmar_rascunho: {
        Args: { p_pedido_id: string }
        Returns: undefined
      }
      pedido_descartar_rascunho: {
        Args: { p_pedido_id: string }
        Returns: undefined
      }
      pedido_item_definir_lote: {
        Args: { p_lote_id: string; p_pedido_item_id: string }
        Returns: undefined
      }
      pedido_receber_sinal: {
        Args: {
          p_chave?: string
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_observacao?: string
          p_pedido_id: string
          p_valor: number
        }
        Returns: Json
      }
      pedido_registrar_entrega: {
        Args: {
          p_itens: Json
          p_observacao?: string
          p_pedido_id: string
          p_recebedor?: string
        }
        Returns: string
      }
      pedido_registrar_ocorrencia: {
        Args: {
          p_etapa?: string
          p_observacao?: string
          p_pedido_item_id: string
          p_produto_substituto_id?: string
          p_quantidade: number
          p_tipo: string
        }
        Returns: string
      }
      pedido_registrar_saida: {
        Args: {
          p_chave?: string
          p_itens: Json
          p_observacao?: string
          p_pedido_id: string
          p_recebedor?: string
          p_tipo?: string
        }
        Returns: string
      }
      pet_agenda_cobertura: {
        Args: { p_agendamento_id: string }
        Returns: Json
      }
      pet_agenda_desfazer_retirada: {
        Args: { p_id: string }
        Returns: undefined
      }
      pet_agenda_retirar: {
        Args: {
          p_agendamento_id: string
          p_chave?: string
          p_pedido_id?: string
          p_usar_pacote?: boolean
        }
        Returns: Json
      }
      pet_agenda_situacao: {
        Args: { p_id: string; p_motivo?: string; p_para: string }
        Returns: undefined
      }
      pet_agendar: { Args: { p_dados: Json }; Returns: string }
      pet_box_salvar: { Args: { p_dados: Json }; Returns: string }
      pet_campo_salvar: { Args: { p_dados: Json }; Returns: string }
      pet_campos_valores_salvar: {
        Args: { p_entidade: string; p_registro_id: string; p_valores: Json }
        Returns: undefined
      }
      pet_comissao_aprovar: { Args: { p_id: string }; Returns: undefined }
      pet_comissao_pagar: {
        Args: { p_forma?: string; p_id: string }
        Returns: undefined
      }
      pet_contato_registrar: {
        Args: {
          p_canal?: string
          p_observacao?: string
          p_pet_id: string
          p_referencia: string
          p_tipo: string
        }
        Returns: undefined
      }
      pet_contatos_pendentes: {
        Args: { p_dias?: number; p_janela?: number; p_tipo: string }
        Returns: Json
      }
      pet_mensagem_modelo_salvar: {
        Args: { p_texto: string; p_tipo: string }
        Returns: undefined
      }
      pet_mensagens_pendentes: {
        Args: { p_janela?: number; p_tipo: string }
        Returns: Json
      }
      pet_minha_agenda: { Args: { p_ate: string; p_de: string }; Returns: Json }
      pet_minha_situacao: {
        Args: { p_id: string; p_para: string }
        Returns: undefined
      }
      pet_os_cobranca: { Args: { p_os_id: string }; Returns: Json }
      pet_os_cobrar: {
        Args: { p_chave?: string; p_os_id: string; p_pedido_id?: string }
        Returns: Json
      }
      pet_os_item_adicionar: {
        Args: { p_dados: Json; p_os_id: string }
        Returns: string
      }
      pet_os_item_remover: { Args: { p_item_id: string }; Returns: undefined }
      pet_os_salvar: { Args: { p_dados: Json }; Returns: string }
      pet_os_situacao: {
        Args: { p_deposito_id?: string; p_os_id: string; p_situacao: string }
        Returns: undefined
      }
      pet_pacote_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      pet_pacote_modelo_salvar: { Args: { p_dados: Json }; Returns: string }
      pet_pacote_vender: {
        Args: {
          p_chave?: string
          p_modelo_id: string
          p_pedido_id?: string
          p_pet_id: string
          p_validade_dias: number
        }
        Returns: Json
      }
      pet_pesagem_excluir: { Args: { p_id: string }; Returns: undefined }
      pet_pesagem_registrar: {
        Args: {
          p_data?: string
          p_observacao?: string
          p_peso_kg: number
          p_pet_id: string
        }
        Returns: string
      }
      pet_preco_calcular: {
        Args: { p_pet_id: string; p_servico_id: string }
        Returns: Json
      }
      pet_preco_remover: { Args: { p_preco_id: string }; Returns: undefined }
      pet_preco_salvar: {
        Args: {
          p_pelagem: string
          p_porte: string
          p_preco: number
          p_raca: string
          p_servico_id: string
        }
        Returns: string
      }
      pet_profissional_salvar: { Args: { p_dados: Json }; Returns: string }
      pet_profissional_vincular: {
        Args: { p_profile_id: string; p_profissional_id: string }
        Returns: undefined
      }
      pet_raca_cadastrar: {
        Args: { p_especie: string; p_nome: string }
        Returns: {
          ativo: boolean
          created_at: string
          especie: string
          id: string
          nome: string
          tenant_id: string
        }
        SetofOptions: {
          from: "*"
          to: "pet_racas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pet_raca_situacao: {
        Args: { p_ativo: boolean; p_id: string }
        Returns: undefined
      }
      pet_racas_listar: {
        Args: { p_inicio?: number }
        Returns: {
          ativo: boolean
          created_at: string
          especie: string
          id: string
          nome: string
          tenant_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "pet_racas"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      pet_reagendar: {
        Args: { p_id: string; p_inicio: string; p_profissional_id?: string }
        Returns: undefined
      }
      pet_salvar: { Args: { p_dados: Json }; Returns: string }
      pet_salvar_com_obito: { Args: { p_dados: Json }; Returns: string }
      pet_servico_salvar: { Args: { p_dados: Json }; Returns: string }
      pet_servicos_por_profissional: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      planejar_entrega: {
        Args: {
          p_itens: Json
          p_motorista_id?: string
          p_observacao?: string
          p_pedido_id: string
          p_previsao?: string
          p_sequencia?: number
          p_veiculo_id?: string
        }
        Returns: string
      }
      pode_filial: { Args: { p_filial_id: string }; Returns: boolean }
      portal_exame_obter: { Args: { p_id: string }; Returns: Json }
      portal_meus_pets: { Args: Record<PropertyKey, never>; Returns: Json }
      portal_pet_itens: { Args: { p_pet_id: string }; Returns: Json }
      portal_receita_obter: { Args: { p_id: string }; Returns: Json }
      portal_resgatar_convite: { Args: { p_codigo: string }; Returns: Json }
      premiacao_abater_conta: {
        Args: {
          p_conta_id: string
          p_observacao?: string
          p_profissional_id: string
          p_valor: number
        }
        Returns: string
      }
      produto_proximo_codigo: { Args: { p_tenant?: string }; Returns: string }
      profissional_converter_em_cliente: {
        Args: { p_profissional_id: string }
        Returns: string
      }
      profissional_saldo_credito: {
        Args: { p_profissional_id: string }
        Returns: number
      }
      recalcular_compra: { Args: { p_id: string }; Returns: undefined }
      recalcular_orcamento: { Args: { p_id: string }; Returns: undefined }
      recalcular_pedido: { Args: { p_id: string }; Returns: undefined }
      receber_compra: {
        Args: {
          p_compra_id: string
          p_documento?: string
          p_gerar_conta?: boolean
          p_itens: Json
          p_observacao?: string
          p_parcelas?: number
          p_vencimento?: string
        }
        Returns: string
      }
      registrar_movimentacao: {
        Args: {
          p_custo?: number
          p_deposito_destino_id?: string
          p_deposito_id: string
          p_documento?: string
          p_motivo?: string
          p_produto_id: string
          p_quantidade: number
          p_tipo: Database["public"]["Enums"]["mov_tipo"]
        }
        Returns: string
      }
      registrar_movimentacao_interno: {
        Args: {
          p_custo?: number
          p_deposito_destino_id?: string
          p_deposito_id: string
          p_documento?: string
          p_motivo?: string
          p_produto_id: string
          p_quantidade: number
          p_tipo: Database["public"]["Enums"]["mov_tipo"]
        }
        Returns: string
      }
      relatorio_fechamento_operador: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          aberto_em: string
          abertura: number
          caixa_id: string
          cancelamentos: number
          cartao_credito: number
          cartao_debito: number
          diferenca: number
          dinheiro: number
          esperado: number
          fechado_em: string
          informado: number
          numero: number
          operador: string
          operador_id: string
          outras: number
          pix: number
          qtd_cancelamentos: number
          qtd_vendas: number
          sangrias: number
          situacao: string
          suprimentos: number
          vendas: number
        }[]
      }
      restaurante_abrir_comanda: {
        Args: {
          p_cliente_nome?: string
          p_couvert?: number
          p_mesa_id?: string
          p_pessoas?: number
          p_taxa_servico?: number
        }
        Returns: string
      }
      restaurante_abrir_delivery: {
        Args: {
          p_bairro?: string
          p_cliente: string
          p_endereco: string
          p_observacao?: string
          p_pagamento?: string
          p_referencia?: string
          p_taxa?: number
          p_telefone: string
          p_troco_para?: number
        }
        Returns: string
      }
      restaurante_atualizar_item: {
        Args: { p_item_id: string; p_situacao: string }
        Returns: undefined
      }
      restaurante_balanca_config: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      restaurante_bloquear_mesa: {
        Args: { p_bloquear: boolean; p_mesa_id: string; p_motivo?: string }
        Returns: undefined
      }
      restaurante_cancelar_comanda: {
        Args: { p_comanda_id: string; p_motivo: string }
        Returns: undefined
      }
      restaurante_cancelar_item: {
        Args: { p_item_id: string; p_motivo?: string }
        Returns: undefined
      }
      restaurante_cancelar_reserva: {
        Args: { p_reserva_id: string }
        Returns: undefined
      }
      restaurante_cardapio_publico: { Args: { p_slug: string }; Returns: Json }
      restaurante_chamado_atender: {
        Args: { p_id: string }
        Returns: undefined
      }
      restaurante_chamar_garcom: {
        Args: { p_mesa_id: string; p_motivo_id?: string; p_slug: string }
        Returns: Json
      }
      restaurante_chamar_info: {
        Args: { p_mesa_id: string; p_slug: string }
        Returns: Json
      }
      restaurante_contexto: {
        Args: { p_perfis: Database["public"]["Enums"]["app_role"][] }
        Returns: string
      }
      restaurante_creditar_comanda: {
        Args: { p_caixa_id: string; p_comanda_id: string; p_pagamentos: Json }
        Returns: number
      }
      restaurante_definir_mesas: {
        Args: { p_filial_id?: string; p_quantidade: number }
        Returns: Json
      }
      restaurante_delivery_avancar: {
        Args: {
          p_comanda_id: string
          p_entregador?: string
          p_situacao: string
        }
        Returns: undefined
      }
      restaurante_delivery_sair: {
        Args: { p_comanda_id: string; p_entregador_id: string }
        Returns: undefined
      }
      restaurante_delivery_taxa: {
        Args: { p_comanda_id: string; p_taxa: number }
        Returns: undefined
      }
      restaurante_devolver_credito: {
        Args: {
          p_caixa_id: string
          p_cobrar_servico?: boolean
          p_comanda_id: string
          p_forma?: Database["public"]["Enums"]["forma_pagamento"]
          p_motivo: string
          p_valor: number
        }
        Returns: number
      }
      restaurante_emitir_senha: {
        Args: { p_comanda_id: string }
        Returns: Json
      }
      restaurante_entregadores_acerto: {
        Args: { p_data: string }
        Returns: {
          diaria: number
          dinheiro_recebido: number
          entregador_id: string
          entregas: number
          nome: string
          repasse_entregas: number
          total_a_pagar: number
        }[]
      }
      restaurante_enviar_cozinha: {
        Args: { p_comanda_id: string }
        Returns: number
      }
      restaurante_externo_aceitar: {
        Args: { p_id: string; p_mapeamento?: Json }
        Returns: string
      }
      restaurante_externo_receber: {
        Args: {
          p_canal: string
          p_codigo: string
          p_pedido: Json
          p_tenant: string
        }
        Returns: string
      }
      restaurante_externo_recusar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      restaurante_fechar_comanda: {
        Args: {
          p_caixa_id?: string
          p_cobrar_servico?: boolean
          p_comanda_id: string
          p_desconto?: number
          p_pagamentos?: Json
        }
        Returns: Json
      }
      restaurante_gestao: { Args: Record<PropertyKey, never>; Returns: boolean }
      restaurante_item_taxa_entrega: {
        Args: { p_tenant: string }
        Returns: string
      }
      restaurante_juntar_comandas: {
        Args: {
          p_destino: string
          p_origens: string[]
          p_usar_taxas_destino?: boolean
        }
        Returns: Json
      }
      restaurante_lancar_item: {
        Args: {
          p_cardapio_item_id: string
          p_comanda_id: string
          p_observacao?: string
          p_opcoes?: string[]
          p_quantidade?: number
        }
        Returns: string
      }
      restaurante_lancar_item_no_cardapio: {
        Args: {
          p_cardapio_id: string
          p_cardapio_item_id: string
          p_comanda_id: string
          p_observacao?: string
          p_opcoes?: string[]
          p_quantidade: number
        }
        Returns: string
      }
      restaurante_lancar_pesagem: {
        Args: {
          p_cardapio_item_id: string
          p_comanda_id: string
          p_observacao?: string
          p_peso_bruto_g: number
          p_tara_id?: string
        }
        Returns: Json
      }
      restaurante_liberado: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      restaurante_movimentar_insumos: {
        Args: { p_item_ids: string[]; p_sentido: string }
        Returns: undefined
      }
      restaurante_operador: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      restaurante_pesagem_calcular: {
        Args: {
          p_cardapio_item_id: string
          p_peso_bruto_g: number
          p_tara_id?: string
        }
        Returns: Json
      }
      restaurante_receber_parcial: {
        Args: {
          p_caixa_id: string
          p_cobrar_servico?: boolean
          p_comanda_id: string
          p_itens?: Json
          p_pagamentos: Json
          p_pagante?: string
          p_pessoas?: number
        }
        Returns: Json
      }
      restaurante_reservar_mesa: {
        Args: {
          p_mesa_id: string
          p_nome: string
          p_observacao?: string
          p_para: string
          p_pessoas?: number
          p_telefone?: string
        }
        Returns: string
      }
      restaurante_sincronizar_offline: { Args: { p: Json }; Returns: Json }
      restaurante_transferir_mesa: {
        Args: { p_comanda_id: string; p_mesa_destino: string }
        Returns: undefined
      }
      saas_assistencia_por_cliente: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          abertas: number
          canceladas: number
          cliente: string
          cliente_id: string
          em_reparo: number
          encerradas: number
          pendentes: number
          plano: string
          tenant_id: string
          ticket_medio: number
          ultima_abertura: string
          valor_pecas: number
          valor_servicos: number
          valor_total: number
        }[]
      }
      saas_baixar_fatura: {
        Args: {
          p_data?: string
          p_fatura_id: string
          p_forma?: string
          p_valor: number
        }
        Returns: undefined
      }
      saas_cobranca_evento: {
        Args: {
          p_acao: string
          p_data: string
          p_forma: string
          p_gateway_id: string
          p_status: string
          p_valor: number
        }
        Returns: string
      }
      saas_cobranca_pendentes: {
        Args: { p_limite?: number }
        Returns: {
          cliente_id: string
          cliente_nome: string
          descricao: string
          documento: string
          email: string
          fatura_id: string
          gateway_cliente_id: string
          valor: number
          vencimento: string
          whatsapp: string
        }[]
      }
      saas_cobranca_vincular_cliente: {
        Args: { p_cliente: string; p_gateway_id: string }
        Returns: string
      }
      saas_cobranca_vincular_fatura: {
        Args: {
          p_boleto_url: string
          p_fatura: string
          p_gateway_id: string
          p_status: string
          p_url: string
        }
        Returns: boolean
      }
      saas_custo_por_tecnico: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          cargo: string
          cliente: string
          cliente_id: string
          comissao: number
          comissao_percentual: number
          custo_hora: number
          custo_mao_obra: number
          custo_total: number
          encerradas: number
          especialidade: string
          horas: number
          ordens: number
          tecnico: string
          tecnico_id: string
          tenant_id: string
          ultima_ordem: string
          valor_pecas: number
          valor_servicos: number
        }[]
      }
      saas_erro_situacao: {
        Args: { p_id: string; p_situacao: string }
        Returns: undefined
      }
      saas_erros_listar: {
        Args: { p_limite?: number; p_situacao?: string }
        Returns: {
          cliente: string
          id: string
          mensagem: string
          navegador: string
          ocorrencias: number
          origem: string
          primeira_vez: string
          rota: string
          situacao: string
          stack: string
          ultima_vez: string
        }[]
      }
      saas_fiscal_por_periodo: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          cliente: string
          cliente_id: string
          cofins: number
          entradas: number
          icms: number
          icms_st: number
          impostos: number
          iss: number
          iss_servico: number
          notas: number
          notas_servico: number
          notas_venda: number
          pis: number
          plano: string
          saidas: number
          saldo_estoque: number
          tenant_id: string
          valor_notas: number
          valor_notas_servico: number
          valor_notas_venda: number
        }[]
      }
      saas_gerar_faturas: { Args: Record<PropertyKey, never>; Returns: number }
      saas_gerar_faturas_auto: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      saas_inadimplencia_rodar: { Args: { p_cliente?: string }; Returns: Json }
      saas_lava_rapido_por_cliente: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      saas_link_atualizar: {
        Args: { p_ativo: boolean; p_id: string; p_rotulo: string }
        Returns: undefined
      }
      saas_link_criar: {
        Args: { p_rotulo?: string; p_slug: string; p_tenant: string }
        Returns: string
      }
      saas_link_usuarios: { Args: { p_tenant: string }; Returns: Json }
      saas_links_listar: { Args: Record<PropertyKey, never>; Returns: Json }
      saas_marcar_enviada: {
        Args: { p_canal?: string; p_fatura_id: string }
        Returns: undefined
      }
      saas_monitoramento_dia: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          acoes: number
          dia: string
          erros_novos: number
          usuarios_ativos: number
        }[]
      }
      saas_monitoramento_resumo: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          acoes: number
          clientes_ativos: number
          clientes_com_erro: number
          clientes_sem_uso: number
          erros_abertos: number
          erros_novos: number
          erros_reincidentes: number
          usuarios_ativos: number
        }[]
      }
      saas_monitoramento_top_erros: {
        Args: { p_ate: string; p_de: string; p_limite?: number }
        Returns: {
          cliente: string
          id: string
          mensagem: string
          ocorrencias: number
          origem: string
          rota: string
          ultima_vez: string
        }[]
      }
      saas_monitoramento_tv: { Args: Record<PropertyKey, never>; Returns: Json }
      saas_monitoramento_uso_cliente: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          acoes: number
          cliente: string
          erros_abertos: number
          erros_periodo: number
          tenant_id: string
          ultima_atividade: string
          ultimo_login: string
          usuarios_ativos: number
        }[]
      }
      saas_notas_por_cliente: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          autorizadas: number
          canceladas: number
          cliente: string
          cliente_id: string
          impostos: number
          notas: number
          plano: string
          rascunhos: number
          tenant_id: string
          ultima_emissao: string
          valor_total: number
        }[]
      }
      saas_registrar_cobranca: {
        Args: {
          p_boleto_url?: string
          p_cliente_id: string
          p_competencia?: string
          p_descricao: string
          p_forma?: string
          p_linha_digitavel?: string
          p_observacao?: string
          p_pix?: string
          p_tipo?: string
          p_valor: number
          p_vencimento: string
        }
        Returns: string
      }
      saas_sincronizar_filiais: {
        Args: { p_cliente_id: string }
        Returns: number
      }
      saas_taxa_inicial_cliente: {
        Args: { p_cliente_id: string }
        Returns: {
          excecao: boolean
          rotulo: string
          valor: number
        }[]
      }
      saas_tempo_real_por_cliente: {
        Args: { p_ate: string; p_de: string }
        Returns: {
          cliente: string
          cliente_id: string
          impostos: number
          locacoes: number
          locacoes_abertas: number
          notas: number
          notas_autorizadas: number
          notas_servico: number
          os_abertas: number
          os_custo: number
          os_pendentes: number
          pedidos: number
          plano: string
          situacao: string
          tenant_id: string
          ultima_locacao: string
          ultima_nota: string
          ultima_os: string
          ultima_venda: string
          valor_locacoes: number
          valor_notas: number
          valor_notas_servico: number
          valor_vendas: number
        }[]
      }
      separacao_salvar: {
        Args: { p_itens: Json; p_pedido_id: string }
        Returns: number
      }
      shopee_gerar_venda: {
        Args: { p_order_sn: string; p_shop_id: number }
        Returns: Json
      }
      sngpc_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      sngpc_envio_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      sngpc_envio_registrar: { Args: { p_dados: Json }; Returns: string }
      sngpc_envio_transmitir: {
        Args: { p_id: string; p_protocolo: string }
        Returns: undefined
      }
      sngpc_envio_xml: { Args: { p_id: string }; Returns: string }
      sngpc_envios: { Args: Record<PropertyKey, never>; Returns: Json }
      sngpc_inventario: { Args: { p_data: string }; Returns: Json }
      sngpc_livro: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: Json
      }
      sngpc_medicamento_salvar: { Args: { p_dados: Json }; Returns: string }
      sngpc_medicamentos: { Args: Record<PropertyKey, never>; Returns: Json }
      sngpc_periodo: {
        Args: { p_fim: string; p_inicio: string }
        Returns: Json
      }
      sngpc_registrar: {
        Args: { p_dados: Json; p_tipo: string }
        Returns: string
      }
      sngpc_responsaveis: { Args: Record<PropertyKey, never>; Returns: Json }
      sngpc_saldo: { Args: { p_data?: string }; Returns: Json }
      solicitar_autorizacao_credito: {
        Args: {
          p_cliente_id: string
          p_motivo?: string
          p_orcamento_id?: string
          p_pedido_id?: string
          p_valor: number
        }
        Returns: string
      }
      taxa_inicial_segmento: {
        Args: { p_ramo: string }
        Returns: {
          rotulo: string
          valor: number
        }[]
      }
      tef_registrar_negada: {
        Args: {
          p_bandeira: string
          p_credenciadora: string
          p_filial_id: string
          p_forma: string
          p_motivo: string
          p_parcelas: number
          p_valor: number
        }
        Returns: string
      }
      transferencia_cancelar: {
        Args: { p_id: string; p_motivo?: string }
        Returns: undefined
      }
      transferencia_criar: {
        Args: {
          p_deposito_destino_id: string
          p_deposito_origem_id: string
          p_itens: Json
          p_observacao?: string
        }
        Returns: string
      }
      transferencia_enviar: { Args: { p_id: string }; Returns: undefined }
      transferencia_receber: {
        Args: { p_id: string; p_itens?: Json; p_observacao?: string }
        Returns: undefined
      }
      tributos_aprox_ajustar: {
        Args: {
          p_estadual: number
          p_importado_federal: number
          p_motivo: string
          p_municipal: number
          p_nacional_federal: number
          p_ncm: string
          p_valido_ate: string
        }
        Returns: string
      }
      tributos_aprox_ajuste_remover: {
        Args: { p_ncm: string }
        Returns: boolean
      }
      tributos_aprox_importar: { Args: { p_linhas: Json }; Returns: number }
      usuario_definir_papeis: {
        Args: {
          p_papeis: Database["public"]["Enums"]["app_role"][]
          p_user_id: string
        }
        Returns: undefined
      }
      valor_parcela: {
        Args: { p_numero: number; p_parcelas: number; p_total: number }
        Returns: number
      }
      vencimento_parcela: {
        Args: { p_numero: number; p_primeiro: string }
        Returns: string
      }
      wa_assistente_preferencias_ler: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      wa_assistente_preferencias_salvar: {
        Args: { p_dados: Json }
        Returns: undefined
      }
      wa_auto_varrer: { Args: Record<PropertyKey, never>; Returns: number }
      wa_automatico_salvar: {
        Args: { p_plano: boolean; p_pronto: boolean }
        Returns: undefined
      }
      wa_enfileirar: {
        Args: { p_referencia: string; p_tipo: string }
        Returns: string
      }
      wa_exige_gestor: { Args: Record<PropertyKey, never>; Returns: string }
      wa_mensagem_cancelar: { Args: { p_id: string }; Returns: undefined }
      wa_mensagem_reenviar: { Args: { p_id: string }; Returns: undefined }
      wa_nome_instancia: { Args: { p_tenant: string }; Returns: string }
      wa_reservar: {
        Args: {
          p_dentro_horario: boolean
          p_por_empresa: number
          p_total: number
        }
        Returns: Json
      }
      wa_resultado: {
        Args: {
          p_erro: string
          p_id: string
          p_id_externo: string
          p_jid: string
          p_ok: boolean
          p_proxima: string
        }
        Returns: undefined
      }
      wa_saida_registrar: {
        Args: { p_instancia: string; p_jid: string; p_numero: string }
        Returns: number
      }
      wa_status: {
        Args: { p_id_externo: string; p_instancia: string; p_status: string }
        Returns: undefined
      }
      webhook_concluir: {
        Args: {
          p_erro?: string
          p_event_id: string
          p_provedor: string
          p_status: string
          p_tentativa: number
        }
        Returns: boolean
      }
      webhook_registrar: {
        Args: {
          p_event_id: string
          p_payload?: Json
          p_provedor: string
          p_tenant_id?: string
        }
        Returns: Json
      }
      zerar_liberado: { Args: { _tenant: string }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "administrador"
        | "gestor"
        | "vendedor"
        | "caixa"
        | "estoquista"
        | "comprador"
        | "financeiro"
        | "logistica"
        | "motorista"
        | "garcom"
        | "cozinha"
        | "profissional"
        | "veterinario"
        | "producao"
        | "contador"
      autorizacao_situacao: "pendente" | "aprovada" | "negada"
      caixa_mov_tipo:
        | "abertura"
        | "entrada"
        | "saida"
        | "sangria"
        | "suprimento"
        | "venda"
        | "recebimento"
        | "fechamento"
      caixa_situacao: "aberto" | "fechado"
      compra_situacao:
        | "rascunho"
        | "cotacao"
        | "aprovado"
        | "pedido_enviado"
        | "parcialmente_recebido"
        | "recebido"
        | "cancelado"
      conta_situacao: "aberto" | "parcial" | "pago" | "cancelado"
      divergencia_tipo: "quantidade" | "produto_errado" | "danificado"
      forma_pagamento:
        | "dinheiro"
        | "pix"
        | "cartao_credito"
        | "cartao_debito"
        | "boleto"
        | "transferencia"
        | "crediario"
      locacao_situacao: "reservada" | "em_andamento" | "devolvida" | "cancelada"
      mov_tipo:
        | "entrada"
        | "saida"
        | "ajuste"
        | "inventario"
        | "transferencia_saida"
        | "transferencia_entrada"
        | "reserva"
        | "liberacao_reserva"
      obra_situacao:
        | "planejamento"
        | "em_andamento"
        | "pausada"
        | "concluida"
        | "cancelada"
      orcamento_situacao:
        | "rascunho"
        | "enviado"
        | "em_negociacao"
        | "aprovado"
        | "rejeitado"
        | "expirado"
      os_situacao:
        | "aberta"
        | "em_analise"
        | "orcamento"
        | "aprovada"
        | "em_reparo"
        | "pronta"
        | "entregue"
        | "cancelada"
      pedido_situacao:
        | "rascunho"
        | "aguardando_pagamento"
        | "aprovado"
        | "separacao"
        | "separado"
        | "conferencia"
        | "pronto_entrega"
        | "em_rota"
        | "entregue"
        | "concluido"
        | "cancelado"
      pessoa_tipo: "PF" | "PJ"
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
    Enums: {
      app_role: [
        "administrador",
        "gestor",
        "vendedor",
        "caixa",
        "estoquista",
        "comprador",
        "financeiro",
        "logistica",
        "motorista",
        "garcom",
        "cozinha",
        "profissional",
        "veterinario",
        "producao",
        "contador",
      ],
      autorizacao_situacao: ["pendente", "aprovada", "negada"],
      caixa_mov_tipo: [
        "abertura",
        "entrada",
        "saida",
        "sangria",
        "suprimento",
        "venda",
        "recebimento",
        "fechamento",
      ],
      caixa_situacao: ["aberto", "fechado"],
      compra_situacao: [
        "rascunho",
        "cotacao",
        "aprovado",
        "pedido_enviado",
        "parcialmente_recebido",
        "recebido",
        "cancelado",
      ],
      conta_situacao: ["aberto", "parcial", "pago", "cancelado"],
      divergencia_tipo: ["quantidade", "produto_errado", "danificado"],
      forma_pagamento: [
        "dinheiro",
        "pix",
        "cartao_credito",
        "cartao_debito",
        "boleto",
        "transferencia",
        "crediario",
      ],
      locacao_situacao: ["reservada", "em_andamento", "devolvida", "cancelada"],
      mov_tipo: [
        "entrada",
        "saida",
        "ajuste",
        "inventario",
        "transferencia_saida",
        "transferencia_entrada",
        "reserva",
        "liberacao_reserva",
      ],
      obra_situacao: [
        "planejamento",
        "em_andamento",
        "pausada",
        "concluida",
        "cancelada",
      ],
      orcamento_situacao: [
        "rascunho",
        "enviado",
        "em_negociacao",
        "aprovado",
        "rejeitado",
        "expirado",
      ],
      os_situacao: [
        "aberta",
        "em_analise",
        "orcamento",
        "aprovada",
        "em_reparo",
        "pronta",
        "entregue",
        "cancelada",
      ],
      pedido_situacao: [
        "rascunho",
        "aguardando_pagamento",
        "aprovado",
        "separacao",
        "separado",
        "conferencia",
        "pronto_entrega",
        "em_rota",
        "entregue",
        "concluido",
        "cancelado",
      ],
      pessoa_tipo: ["PF", "PJ"],
    },
  },
} as const
