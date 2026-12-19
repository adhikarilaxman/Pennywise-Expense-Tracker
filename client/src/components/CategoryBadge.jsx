import { categoryLabel } from '../data/categories.js';

function CategoryBadge({ category }) {
  return (
    <span className={`category-badge category-${category}`}>
      <span className="category-dot" aria-hidden="true" />
      {categoryLabel(category)}
    </span>
  );
}

export default CategoryBadge;
