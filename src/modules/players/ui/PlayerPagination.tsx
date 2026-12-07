import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import { pageRange } from './pageRange';
import {
  Pagination,
  PaginationContent,
  PaginationDisabled,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/ui/pagination';

type PlayerPaginationProps = {
  page: number;
  pageCount: number;
  summary: string;
  renderPageLink: (page: number) => ReactElement<Record<string, unknown>>;
};

type PageLinksProps = Omit<PlayerPaginationProps, 'summary'>;

export function PlayerPagination({
  page,
  pageCount,
  summary,
  renderPageLink,
}: PlayerPaginationProps) {
  return (
    <div className="flex flex-col gap-base">
      <p className="type-body-md m-0 text-muted">{summary}</p>
      {pageCount > 1 && (
        <>
          <PageLinks
            page={page}
            pageCount={pageCount}
            renderPageLink={renderPageLink}
          />
          <CompactPageLinks
            page={page}
            pageCount={pageCount}
            renderPageLink={renderPageLink}
          />
        </>
      )}
    </div>
  );
}

// Previous and Next render as a disabled link at either end.
function PreviousItem({
  page,
  renderPageLink,
}: Pick<PageLinksProps, 'page' | 'renderPageLink'>) {
  const { t } = useTranslation();
  const text = t('players.pagination.previous');

  return (
    <PaginationItem>
      {page > 1 ? (
        <PaginationPrevious text={text} render={renderPageLink(page - 1)} />
      ) : (
        <PaginationDisabled>{text}</PaginationDisabled>
      )}
    </PaginationItem>
  );
}

function NextItem({ page, pageCount, renderPageLink }: PageLinksProps) {
  const { t } = useTranslation();
  const text = t('players.pagination.next');

  return (
    <PaginationItem>
      {page < pageCount ? (
        <PaginationNext text={text} render={renderPageLink(page + 1)} />
      ) : (
        <PaginationDisabled>{text}</PaginationDisabled>
      )}
    </PaginationItem>
  );
}

function PageLinks({ page, pageCount, renderPageLink }: PageLinksProps) {
  const { t } = useTranslation();
  return (
    <Pagination
      aria-label={t('players.pagination.label')}
      className="hidden tablet:flex"
    >
      <PaginationContent>
        <PreviousItem page={page} renderPageLink={renderPageLink} />
        {pageRange(page, pageCount).map((item, index) => (
          <PaginationItem
            key={item === 'ellipsis' ? `ellipsis-${index}` : item}
          >
            {item === 'ellipsis' ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink
                isActive={item === page}
                render={renderPageLink(item)}
              >
                {item}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <NextItem
          page={page}
          pageCount={pageCount}
          renderPageLink={renderPageLink}
        />
      </PaginationContent>
    </Pagination>
  );
}

// Below 744px: "Previous · Page N of M · Next". Both variants are rendered and
// switched in CSS, so the hidden one is display:none and out of the a11y tree.
function CompactPageLinks({ page, pageCount, renderPageLink }: PageLinksProps) {
  const { t } = useTranslation();
  return (
    <Pagination
      aria-label={t('players.pagination.label')}
      className="flex tablet:hidden"
    >
      <PaginationContent className="w-full justify-between gap-xs">
        <PreviousItem page={page} renderPageLink={renderPageLink} />
        <PaginationItem aria-hidden="true" className="text-muted">
          ·
        </PaginationItem>
        <PaginationItem className="type-body-md text-ink">
          {t('players.pagination.pageOf', { page, count: pageCount })}
        </PaginationItem>
        <PaginationItem aria-hidden="true" className="text-muted">
          ·
        </PaginationItem>
        <NextItem
          page={page}
          pageCount={pageCount}
          renderPageLink={renderPageLink}
        />
      </PaginationContent>
    </Pagination>
  );
}
