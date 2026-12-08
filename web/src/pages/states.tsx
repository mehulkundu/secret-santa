import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Spinner } from '@/components/ui/spinner';
import { Sheet } from '@/lib/shared';

export const Loading = () => <Spinner className="mx-auto size-6" />;

export function Failed({ message }: { message: string }) {
  return (
    <Sheet>
      <Empty>
        <EmptyHeader>
          <EmptyTitle>That didn’t open</EmptyTitle>
          <EmptyDescription>{message}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={() => location.reload()}>Try again</Button>
          <a href="#/" className="underline underline-offset-4">Go to the start</a>
        </EmptyContent>
      </Empty>
    </Sheet>
  );
}
