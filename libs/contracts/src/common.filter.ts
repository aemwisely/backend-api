import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class CommonFilter {
  @ApiProperty({ required: false, default: 1, minimum: 1, type: 'integer' })
  @Transform(({ value }) => Number(value))
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  page: number = 1;

  @ApiProperty({
    required: false,
    default: 10,
    minimum: 1,
    maximum: 100,
    type: 'integer',
  })
  @Transform(({ value }) => Number(value))
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  // Transformed twice: a query string in the gateway, then a real boolean in the service.
  @ApiProperty({ required: false, default: true })
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsOptional()
  @IsBoolean()
  pagination: boolean = true;

  // `this: void` lets callers destructure these helpers from the filter.
  getOffset(this: void, value: CommonFilter): number {
    return (value.page - 1) * value.limit;
  }

  getPageCount(this: void, limit: number, total: number): number {
    return Math.ceil(total / limit);
  }
}
