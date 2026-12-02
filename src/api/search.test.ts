import {
  buildSearchQuery,
  getNextSearchOffset,
  MOCK_SERVICE_CENTER_RESULTS,
  SEARCH_PAGE_SIZE,
  toMasterSearchItem,
  toServiceCenterSearchItem,
} from './search';
import { MOCK_SERVICE_CENTERS } from './serviceCenters';

describe('search pagination', () => {
  it('requests the second page with offset 20', () => {
    const query = buildSearchQuery(
      { city: 'Львів', categoryId: 1 },
      SEARCH_PAGE_SIZE,
    );

    expect(query).toContain('limit=20');
    expect(query).toContain('offset=20');
    expect(query).toContain('city=%D0%9B%D1%8C%D0%B2%D1%96%D0%B2');
  });

  it('returns the next offset while more results are available', () => {
    const firstPage = {
      items: Array.from({ length: 20 }, (_, id) => ({ id })),
      total: 21,
    };

    expect(getNextSearchOffset(firstPage, [firstPage])).toBe(20);
  });

  it('stops pagination after the final result is loaded', () => {
    const firstPage = {
      items: Array.from({ length: 20 }, (_, id) => ({ id })),
      total: 21,
    };
    const secondPage = {
      items: [{ id: 21 }],
      total: 21,
    };

    expect(getNextSearchOffset(secondPage, [firstPage, secondPage])).toBeUndefined();
  });

  it('stops pagination when the last page is empty', () => {
    const firstPage = {
      items: Array.from({ length: 20 }, (_, id) => ({ id })),
      total: 21,
    };
    const emptyPage = { items: [], total: 21 };

    expect(getNextSearchOffset(emptyPage, [firstPage, emptyPage])).toBeUndefined();
  });
});


describe('search response mapping', () => {
  it('maps master search response to the mobile model', () => {
    const result = toMasterSearchItem({
      id: 12,
      public_id: 247,
      first_name: 'Андрій',
      last_name: 'Мельник',
      avatar_url: null,
      city: 'Львів',
      district: 'Франківський',
      experience_years: 5,
      call_out_price: 500,
      schedule: 'Пн–Пт',
      is_volunteer: true,
      rating: 4.8,
      reviews_count: 32,
      categories: [
        { id: 1, name: 'Home appliances', name_uk: 'Побутова техніка' },
        { id: 2, name: 'Electricity', name_uk: null },
      ],
    });

    expect(result).toEqual({
      id: 12,
      publicId: 247,
      firstName: 'Андрій',
      lastName: 'Мельник',
      avatarUrl: null,
      isVolunteer: true,
      rating: 4.8,
      reviewsCount: 32,
      specializations: ['Побутова техніка', 'Electricity'],
    });
  });

  it('maps service center search response to the mobile model', () => {
    const result = toServiceCenterSearchItem({
      id: 18,
      public_id: 1182,
      name: 'ТехноСервіс',
      address: null,
      city: 'Львів',
      rating: null,
      reviews_count: 0,
      is_open: false,
      working_status: 'Зачинено',
    });

    expect(result).toEqual({
      id: 18,
      publicId: 1182,
      name: 'ТехноСервіс',
      address: null,
      city: 'Львів',
      rating: null,
      reviewsCount: 0,
      isOpen: false,
      workingStatus: 'Зачинено',
    });
  });
});

describe('service center demo search data', () => {
  it('uses the same data as the service center profiles', () => {
    expect(MOCK_SERVICE_CENTER_RESULTS.items).toEqual(
      MOCK_SERVICE_CENTERS.map((center) => ({
        id: center.id,
        publicId: center.publicId,
        name: center.name,
        address: center.address,
        city: center.city,
        rating: center.rating,
        reviewsCount: center.reviewsCount,
        isOpen: center.isOpen,
        workingStatus: center.workingStatus,
      })),
    );
  });

  it('contains distinct profiles for both demo service centers', () => {
    expect(
      MOCK_SERVICE_CENTER_RESULTS.items.map(({ publicId, name }) => ({
        publicId,
        name,
      })),
    ).toEqual([
      { publicId: 1182, name: 'ТехноСервіс' },
      { publicId: 1204, name: 'Майстерня Плюс' },
    ]);
  });
});
