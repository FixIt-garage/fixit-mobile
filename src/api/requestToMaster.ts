import { useMutation, useQueryClient } from '@tanstack/react-query';
import { issueTitleFromDescription, type IssueDraft } from '../issueDraft';
import { useClearRequestDraft } from '../useClearRequestDraft';
import { createIssue, type CreateIssueInput } from './issues';

export function buildMasterRequest(draft: IssueDraft, masterId: number): CreateIssueInput {
  return {
    title: issueTitleFromDescription(draft.description),
    description: draft.description.trim(),
    category_id: draft.categoryId,
    assignee_master_id: masterId,
  };
}

export function useSendRequestToMaster(masterId: number) {
  const queryClient = useQueryClient();
  const clearDraft = useClearRequestDraft();

  return useMutation({
    mutationFn: (draft: IssueDraft) => createIssue(buildMasterRequest(draft, masterId)),
    // React Query чекає на цей onSuccess, і лише потім викликає onSuccess із mutate()
    // (перехід на екран заявки). Тож деталі відкриваються тоді, коли чернетку вже видалено.
    onSuccess: async () => {
      // Заявку створено, тож чернетка з головної більше не потрібна:
      // інакше після перезапуску вона підставиться знову і її можна надіслати вдруге.
      // clearDraft не кидає помилок: збій локального сховища не має виглядати як збій надсилання.
      await clearDraft();
      void queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}
