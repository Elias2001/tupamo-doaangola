import * as React from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (item: T) => React.ReactNode;
  hideOnMobile?: boolean;
  className?: string;
}

interface ResponsiveTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
  onRowClick?: (item: T) => void;
  emptyState?: React.ReactNode;
  cardClassName?: string;
  tableClassName?: string;
  renderMobileCard?: (item: T, columns: Column<T>[]) => React.ReactNode;
  actions?: (item: T) => React.ReactNode;
}

function ResponsiveTable<T extends Record<string, any>>({
  data,
  columns,
  keyExtractor,
  onRowClick,
  emptyState,
  cardClassName,
  tableClassName,
  renderMobileCard,
  actions,
}: ResponsiveTableProps<T>) {
  const isMobile = useIsMobile();

  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  // Mobile: Render as cards
  if (isMobile) {
    return (
      <div className="space-y-3">
        {data.map((item) => {
          if (renderMobileCard) {
            return (
              <div key={keyExtractor(item)}>
                {renderMobileCard(item, columns)}
              </div>
            );
          }

          return (
            <Card
              key={keyExtractor(item)}
              className={cn(
                "cursor-pointer hover:bg-accent/50 transition-colors",
                cardClassName
              )}
              onClick={() => onRowClick?.(item)}
            >
              <CardContent className="p-4 space-y-2">
                {columns
                  .filter((col) => !col.hideOnMobile)
                  .map((column) => {
                    const value = column.render
                      ? column.render(item)
                      : item[column.key as keyof T];

                    return (
                      <div
                        key={String(column.key)}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-sm text-muted-foreground font-medium">
                          {column.header}
                        </span>
                        <span className={cn("text-sm text-right", column.className)}>
                          {value as React.ReactNode}
                        </span>
                      </div>
                    );
                  })}
                {actions && (
                  <div className="pt-2 border-t flex justify-end gap-2">
                    {actions(item)}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  // Desktop: Render as table
  return (
    <div className={cn("overflow-x-auto", tableClassName)}>
      <table className="w-full caption-bottom text-sm">
        <thead className="[&_tr]:border-b">
          <tr className="border-b transition-colors">
            {columns.map((column) => (
              <th
                key={String(column.key)}
                className={cn(
                  "h-12 px-4 text-left align-middle font-medium text-muted-foreground",
                  column.className
                )}
              >
                {column.header}
              </th>
            ))}
            {actions && (
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Ações
              </th>
            )}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child]:border-0">
          {data.map((item) => (
            <tr
              key={keyExtractor(item)}
              className={cn(
                "border-b transition-colors hover:bg-muted/50",
                onRowClick && "cursor-pointer"
              )}
              onClick={() => onRowClick?.(item)}
            >
              {columns.map((column) => {
                const value = column.render
                  ? column.render(item)
                  : item[column.key as keyof T];

                return (
                  <td
                    key={String(column.key)}
                    className={cn("p-4 align-middle", column.className)}
                  >
                    {value as React.ReactNode}
                  </td>
                );
              })}
              {actions && (
                <td className="p-4 align-middle">
                  <div className="flex gap-2">{actions(item)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { ResponsiveTable };
export type { Column, ResponsiveTableProps };
