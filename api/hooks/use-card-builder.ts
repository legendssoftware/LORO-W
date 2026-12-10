'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '@/api/hooks/use-api-client';
import {
  createCard,
  deleteCard,
  duplicateCard,
  getCard,
  getCardStyle,
  getMyCard,
  listCards,
  publishCard,
  resetCardStyle,
  saveCard,
  saveCardStyle,
  uploadCardAsset,
} from '@/api/endpoints/card-builder';
import type { CardDesign } from '@/api/types/card-builder';

export const CARD_BUILDER_KEY = ['card-builder'] as const;

export function useMyCard() {
  const client = useApiClient();
  return useQuery({
    queryKey: [...CARD_BUILDER_KEY, 'me'],
    queryFn: () => getMyCard(client),
  });
}

export function useCard(uid: number | null) {
  const client = useApiClient();
  return useQuery({
    queryKey: [...CARD_BUILDER_KEY, 'card', uid],
    queryFn: () => getCard(client, uid as number),
    enabled: uid != null,
  });
}

export function useCards() {
  const client = useApiClient();
  return useQuery({
    queryKey: [...CARD_BUILDER_KEY, 'list'],
    queryFn: () => listCards(client),
  });
}

export function useCardStyle() {
  const client = useApiClient();
  return useQuery({
    queryKey: [...CARD_BUILDER_KEY, 'style'],
    queryFn: () => getCardStyle(client),
  });
}

export function useCardMutations() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: CARD_BUILDER_KEY });
  };

  return {
    save: useMutation({
      mutationFn: (input: { uid: number; body: Record<string, unknown> }) => saveCard(client, input.uid, input.body),
      onSuccess: invalidate,
    }),
    create: useMutation({
      mutationFn: (name: string) => createCard(client, name),
      onSuccess: invalidate,
    }),
    publish: useMutation({
      mutationFn: (input: { uid: number; isPublished: boolean }) => publishCard(client, input.uid, input.isPublished),
      onSuccess: invalidate,
    }),
    duplicate: useMutation({
      mutationFn: (uid: number) => duplicateCard(client, uid),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (uid: number) => deleteCard(client, uid),
      onSuccess: invalidate,
    }),
    resetStyle: useMutation({
      mutationFn: (uid: number) => resetCardStyle(client, uid),
      onSuccess: invalidate,
    }),
    upload: useMutation({
      mutationFn: (input: { uid: number; kind: 'profile' | 'company_logo' | 'background'; file: File }) =>
        uploadCardAsset(client, input.uid, input.kind, input.file),
      onSuccess: invalidate,
    }),
    saveStyle: useMutation({
      mutationFn: (design: Partial<CardDesign>) => saveCardStyle(client, design),
      onSuccess: invalidate,
    }),
  };
}
