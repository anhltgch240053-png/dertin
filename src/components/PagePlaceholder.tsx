import type { ReactNode } from 'react';

/** Khung trang dùng chung. Thay phần `todo` bằng UI thật khi làm feature. */
export function PagePlaceholder({ title, description, owner, todos, children }: {
  title: string;
  description: string;
  owner: string;
  todos: string[];
  children?: ReactNode;
}) {
  return (
    <section className="page" aria-labelledby="page-title">
      <h1 id="page-title">{title}</h1>
      <p>{description}</p>
      <span className="chip">Nhánh: {owner}</span>
      {children}
      <div className="todo">
        <strong>TODO</strong>
        <ul>{todos.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
    </section>
  );
}
