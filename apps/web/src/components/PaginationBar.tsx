export function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : page * pageSize + 1;
  const end = Math.min((page + 1) * pageSize, total);

  return (
    <div className="flex shrink-0 items-center justify-between border-t-2 bg-white px-5 py-3">
      <div className="flex">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
          className="mr-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-500 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= pageCount - 1}
          onClick={() => onPageChange(page + 1)}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-500 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
      <p className="text-sm text-gray-500">
        Showing {start}-{end} of {total}
      </p>
    </div>
  );
}
