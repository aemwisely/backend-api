import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CommonFilter } from './common.filter';

describe('CommonFilter', () => {
  it.each([{}, { page: '2', limit: '5' }, { pagination: 'false' }])(
    'keeps its values when transformed again after the queue: %j',
    (query) => {
      const gateway = plainToInstance(CommonFilter, query);
      const service = plainToInstance(
        CommonFilter,
        JSON.parse(JSON.stringify(gateway)) as object,
      );

      expect(validateSync(service)).toHaveLength(0);
      expect(service).toEqual(gateway);
      expect(service.pagination).toBe(query.pagination !== 'false');
    },
  );

  it.each([
    { page: '0' },
    { limit: 'abc' },
    { limit: '101' },
    { pagination: 'abc' },
  ])('rejects %j', (query) => {
    expect(validateSync(plainToInstance(CommonFilter, query))).toHaveLength(1);
  });
});
