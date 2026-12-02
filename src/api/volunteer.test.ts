import { ApiError } from '../../api/client';
import {
  MOCK_VOLUNTEER_REQUEST_DETAIL,
  formatVolunteerPlace,
  joinErrorMessage,
  toVolunteerRequest,
  toVolunteerRequestDetail,
  volunteerJoinState,
  volunteerRequestsQuery,
} from './volunteer';

const RESPONSE = {
  id: 7,
  title: 'Полагодити обігрівачі в притулку',
  description: 'Потрібні електрики',
  category_id: 2,
  address: 'вул. Сихівська, 10',
  city: 'Львів',
  district: 'Сихів',
  event_date: '2026-12-05T10:00:00Z',
  status: 'open',
  joined: 2,
  needed: 5,
  is_joined: false,
  organization: { id: 3, name: 'БФ «Тепла хата»', is_verified: true },
};

describe('toVolunteerRequest', () => {
  it('maps the card fields', () => {
    expect(toVolunteerRequest(RESPONSE)).toEqual({
      id: 7,
      title: 'Полагодити обігрівачі в притулку',
      organizationName: 'БФ «Тепла хата»',
      eventDate: new Date('2026-12-05T10:00:00Z'),
      place: 'Сихів',
      joined: 2,
      needed: 5,
      isJoined: false,
    });
  });

  it('falls back to the city when there is no district', () => {
    expect(toVolunteerRequest({ ...RESPONSE, district: null })?.place).toBe('Львів');
  });

  it('keeps an unlimited request without a limit', () => {
    expect(toVolunteerRequest({ ...RESPONSE, needed: null })?.needed).toBeNull();
  });

  it('skips a request without a date', () => {
    expect(toVolunteerRequest({ ...RESPONSE, event_date: null })).toBeNull();
  });
});

describe('volunteerRequestsQuery', () => {
  it('adds the city only when it is known', () => {
    expect(volunteerRequestsQuery('Львів', 3, 0)).toBe(
      `city=${encodeURIComponent('Львів')}&limit=3&offset=0`,
    );
    expect(volunteerRequestsQuery(null, 3, 0)).toBe('limit=3&offset=0');
  });
});

describe('toVolunteerRequestDetail', () => {
  it('maps the details and participants', () => {
    expect(
      toVolunteerRequestDetail({
        ...RESPONSE,
        participants: [{ id: 4, first_name: 'Іван', avatar_url: null }],
      }),
    ).toEqual({
      id: 7,
      title: 'Полагодити обігрівачі в притулку',
      description: 'Потрібні електрики',
      organizationName: 'БФ «Тепла хата»',
      eventDate: new Date('2026-12-05T10:00:00Z'),
      address: 'вул. Сихівська, 10',
      place: 'Львів, вул. Сихівська, 10 (Сихів)',
      joined: 2,
      needed: 5,
      isJoined: false,
      isOpen: true,
      participants: [{ id: 4, firstName: 'Іван', avatarUrl: null }],
    });
  });
});

describe('formatVolunteerPlace', () => {
  it('joins the known parts', () => {
    expect(formatVolunteerPlace('Львів', null, 'Сихів')).toBe('Львів (Сихів)');
    expect(formatVolunteerPlace(null, null, 'Сихів')).toBe('Сихів');
    expect(formatVolunteerPlace(null, null, null)).toBe('');
  });
});

describe('volunteerJoinState', () => {
  const now = new Date(2026, 11, 1);
  const request = { ...MOCK_VOLUNTEER_REQUEST_DETAIL, eventDate: new Date(2026, 11, 13) };

  it('detects every state', () => {
    expect(volunteerJoinState(request, now)).toBe('open');
    expect(volunteerJoinState({ ...request, joined: 5 }, now)).toBe('full');
    expect(volunteerJoinState({ ...request, isOpen: false }, now)).toBe('finished');
    expect(volunteerJoinState({ ...request, eventDate: new Date(2026, 10, 1) }, now)).toBe(
      'finished',
    );
    expect(volunteerJoinState({ ...request, joined: 5, isJoined: true }, now)).toBe('joined');
    expect(volunteerJoinState({ ...request, needed: null, joined: 50 }, now)).toBe('open');
  });
});

describe('joinErrorMessage', () => {
  it('explains why joining failed', () => {
    expect(joinErrorMessage(new ApiError(409, { detail: 'The request is full' }))).toBe(
      'Усі місця вже зайняті.',
    );
    expect(joinErrorMessage(new ApiError(409, { detail: 'The event has already happened' }))).toBe(
      'Набір на цю подію вже завершено.',
    );
    expect(
      joinErrorMessage(new ApiError(409, { detail: 'You have already joined this request' })),
    ).toBe('Ви вже долучились до цього запиту.');
    expect(joinErrorMessage(new ApiError(404, null))).toBe('Запит більше не доступний.');
    expect(joinErrorMessage(new Error('offline'))).toBe(
      'Не вдалося долучитися. Перевірте інтернет і спробуйте ще раз.',
    );
  });
});
