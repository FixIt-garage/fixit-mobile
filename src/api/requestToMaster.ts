import { useMutation, useQueryClient } from '@tanstack/react-query';
import { issueTitleFromDescription, type IssueDraft } from '../issueDraft';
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

  return useMutation({
    mutationFn: (draft: IssueDraft) => createIssue(buildMasterRequest(draft, masterId)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}
