import { useEffect, useMemo, useState } from "react";

const STRAPI_URL = (import.meta.env.VITE_STRAPI_URL || "http://localhost:1337").replace(/\/$/, "");
const PRODUCTS_ENDPOINT = `${STRAPI_URL}/api/products?populate=*`;

function matchesCategory(productCategory, selectedCategory) {
  const productValue = productCategory.toLowerCase();
  const selectedValue = selectedCategory.toLowerCase();
  return selectedValue === "phones"
    ? productValue === "phone" || productValue === "phones"
    : productValue === selectedValue;
}

function getText(value) {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(getText).filter(Boolean).join(", ");
  if (value && typeof value === "object") {
    const fields = value.data?.attributes ?? value.attributes ?? value.data ?? value;
    return fields.Name ?? fields.name ?? fields.Title ?? fields.title ?? "";
  }
  return "";
}

function getImageUrl(phones) {
  const media = phones?.data ?? phones;
  const firstImage = Array.isArray(media) ? media[0] : null;
  const image = firstImage?.attributes ?? firstImage;
  const url = image?.url;
  if (!url) return "";
  return url.startsWith("http") ? url : `${STRAPI_URL}${url}`;
}

function normalizeProduct(entry) {
  const fields = entry.attributes ?? entry;
  const name = getText(fields.Name);
  const price = Number(fields.Price);
  const documentId = entry.documentId ?? fields.documentId;
  if (!documentId || !name || !Number.isFinite(price)) {
    throw new Error("A product is missing its documentId, Name, or valid Price.");
  }

  return {
    documentId,
    name,
    price,
    description: getText(fields.Description),
    brand: getText(fields.Brand),
    category: getText(fields.Category),
    stock: fields.Stock,
    image: getImageUrl(fields.Phones),
  };
}

const formatPrice = (price) => `Rs. ${price.toLocaleString("en-LK")}`;

function ProductCard({ product, onAdd }) {
  return (
    <article className="card">
      <div className="thumb">
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" />
        ) : (
          <span className="product-image-empty">No image available</span>
        )}
      </div>
      <div className="info">
        <h3>{product.name}</h3>
        <p className="spec">{product.brand}</p>
        <p className="spec">{product.category}</p>
        {product.description && <p className="spec">{product.description}</p>}
        <div className="row">
          <div>
            <strong>{formatPrice(product.price)}</strong>
            <p className="spec">Stock: {product.stock ?? "—"}</p>
          </div>
          <button className="add" onClick={() => onAdd(product)}>Add to cart</button>
        </div>
      </div>
    </article>
  );
}

export default function Products({ category, query, onAdd, onCountChange }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProducts() {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(PRODUCTS_ENDPOINT, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`Could not load products (HTTP ${response.status}).`);
        }

        const result = await response.json();
        if (!Array.isArray(result.data)) {
          throw new Error("The products response has an unexpected format.");
        }

        setProducts(result.data.map(normalizeProduct));
      } catch (fetchError) {
        if (fetchError.name !== "AbortError") {
          setError(fetchError.message || "Could not load products from Strapi.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchProducts();
    return () => controller.abort();
  }, []);

  const visible = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSelectedCategory =
        category === "All" || matchesCategory(product.category, category);
      const matchesSearch =
        !searchTerm ||
        [product.name, product.brand, product.category, product.description]
          .join(" ")
          .toLowerCase()
          .includes(searchTerm);
      return matchesSelectedCategory && matchesSearch;
    });
  }, [category, products, query]);

  useEffect(() => {
    onCountChange(visible.length);
  }, [onCountChange, visible.length]);

  if (loading) return <p className="products-status">Loading products…</p>;
  if (error) return <p className="products-error" role="alert">{error}</p>;
  if (!visible.length) {
    return <p className="empty">No products match “{query}”. Try another search.</p>;
  }

  const groups =
    category === "All"
      ? [...new Set(visible.map((product) => product.category))]
      : [category];

  return groups.map((group) => {
    const groupProducts = visible.filter((product) =>
      category === "All"
        ? product.category.toLowerCase() === group.toLowerCase()
        : matchesCategory(product.category, group)
    );
    if (!groupProducts.length) return null;

    return (
      <section
        className="catalog-group"
        key={group}
        aria-label={category === "All" ? undefined : group}
        aria-labelledby={category === "All" ? `group-${group}` : undefined}
      >
        {category === "All" && (
          <h3 className="group-title" id={`group-${group}`}>{group}</h3>
        )}
        <div className="grid">
          {groupProducts.map((product) => (
            <ProductCard key={product.documentId} product={product} onAdd={onAdd} />
          ))}
        </div>
      </section>
    );
  });
}
