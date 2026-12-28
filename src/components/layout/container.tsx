import type { ReactNode } from 'react';

type ContainerProps = {
  children: ReactNode;
};

export default function Container({ children }: ContainerProps) {
  return <div className="max-w-7x1 mx-auto w-full px-6 md:px-8 lg:px-12">{children}</div>;
}
