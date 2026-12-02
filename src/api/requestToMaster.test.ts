import { buildMasterRequest } from './requestToMaster';

describe('buildMasterRequest', () => {
  it('builds a request to the master from the search draft', () => {
    expect(
      buildMasterRequest(
        { categoryId: 4, description: '  Пральна машина не зливає воду. Шумить.  ' },
        12,
      ),
    ).toEqual({
      title: 'Пральна машина не зливає воду',
      description: 'Пральна машина не зливає воду. Шумить.',
      category_id: 4,
      assignee_master_id: 12,
    });
  });
});
