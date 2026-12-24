import "./Products.css";
import { useEffect, useState } from "react";
import { getAdminScoopConfig } from "../../../services/adminService";
import { Link } from "react-router-dom";
import { Plus, ChevronRight } from "lucide-react";
import { getProducts } from "../../../services/productService";
import type { Product } from "../../../types/product";

const categories = [
  {
    key: "scoops",
    title: "Scoops",
  },
  {
    key: "jewellery",
    title: "Jewellery",
  },
  {
    key: "kawaii",
    title: "Kawaii",
  },
] as const;

function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [scoopConfig, setScoopConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");

  const toggleCategoryExpand = (key: string) => {
    setExpandedCategories((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    Promise.all([getProducts(), getAdminScoopConfig()])
      .then(([productData, scoopData]) => {
        setProducts(productData);
        if (scoopData && scoopData.setting) {
          setScoopConfig({
            firstScoopPrice: scoopData.setting.firstScoopPrice,
            additionalScoopPrice: scoopData.setting.additionalScoopPrice,
            imageUrl: scoopData.setting.imageUrl || "/images/Scoop-Board.webp",
          });
        } else {
          setScoopConfig(scoopData);
        }
      })
      .catch((error) => {
        console.error("Could not load products:", error);
        setMessage("Could not load products.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="admin-page products-admin-page">
        <div className="products-loading">
          Loading products...
        </div>
      </div>
    );
  }

  if (message) {
    return (
      <div className="admin-page products-admin-page">
        <div className="products-error">
          {message}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page products-admin-page">
      <div className="products-admin-header">
        <div className="products-admin-heading-copy">
          <h1>Products</h1>
          <p>Manage your store collection.</p>
        </div>

        <Link
          to="/admin/products/add"
          className="products-add-button"
        >
          <Plus size={17} />
          Add Product
        </Link>
      </div>

      <div className="products-admin-tools">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name or SKU…"
          aria-label="Search products"
          className="products-admin-search"
        />
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
          aria-label="Filter by stock"
          className="products-admin-stock-filter"
        >
          <option value="all">All stock</option>
          <option value="low">Low stock (&lt; 5)</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      <div className="product-category-sections">
        {categories.map((category) => {
          const isScoopCat = category.key === "scoops";
          const visiblePool = products.filter((product) => {
            const matchesSearch =
              !search.trim() ||
              product.name.toLowerCase().includes(search.trim().toLowerCase()) ||
              (product.sku || "").toLowerCase().includes(search.trim().toLowerCase());
            const matchesStock =
              stockFilter === "all" ||
              (stockFilter === "low" && product.stock > 0 && product.stock < 5) ||
              (stockFilter === "out" && product.stock === 0);
            return matchesSearch && matchesStock;
          });
          const categoryProducts = isScoopCat
            ? visiblePool.filter(
                (p) =>
                  p.category.toLowerCase() === "scoop" ||
                  p.category.toLowerCase() === "scoops"
              )
            : visiblePool.filter(
                (product) =>
                  product.category.toLowerCase() === category.key
              );

          const isExpanded = Boolean(expandedCategories[category.key]);
          const visibleProducts = isExpanded || search.trim() || stockFilter !== "all" ? categoryProducts : categoryProducts.slice(0, 2);
          const totalCount = categoryProducts.length;

          return (
            <section
              className="admin-product-category-section"
              key={category.key}
            >
              <div className="product-category-header">
                <div>
                  <h2>{category.title}</h2>

                  <span>
                    {`${totalCount} ${totalCount === 1 ? "product" : "products"}`}
                  </span>
                </div>

                {!isScoopCat && categoryProducts.length > 2 && (
                  <button
                    type="button"
                    className="category-view-all"
                    onClick={() => toggleCategoryExpand(category.key)}
                  >
                    {isExpanded ? "Show fewer" : "View all"}
                    <ChevronRight
                      size={16}
                      style={{
                        transform: isExpanded ? "rotate(-90deg)" : "rotate(90deg)",
                        transition: "transform 0.2s ease",
                      }}
                    />
                  </button>
                )}
              </div>

              {isScoopCat ? (
                <div className="admin-product-grid admin-scoop-grid">
                  {scoopConfig && (
                    <Link
                      to="/admin/scoop-management"
                      className="admin-product-tile admin-scoop-tile"
                    >
                      <div className="admin-scoop-product-image">
                        <img
                          src={scoopConfig.imageUrl || "/images/Scoop-Board.webp"}
                          alt="Mystery Scoop"
                        />
                      </div>

                      <div className="admin-scoop-product-content">
                        <div>
                          <h3>Mystery Scoop (Signature)</h3>
                          <span className="admin-scoop-manage-label">
                            Manage scoop settings
                          </span>
                        </div>

                        <div className="admin-scoop-pricing">
                          <div>
                            <span className="admin-scoop-price-label">First scoop</span>
                            <strong>₹{scoopConfig.firstScoopPrice}</strong>
                          </div>
                          <div>
                            <span className="admin-scoop-price-label">Additional scoop</span>
                            <strong>₹{scoopConfig.additionalScoopPrice}</strong>
                          </div>
                        </div>
                      </div>
                    </Link>
                  )}

                  {visibleProducts.map((product) => (
                    <Link
                      key={product.id}
                      to={`/admin/products/${product.id}`}
                      className="admin-product-tile"
                    >
                      <div className="admin-product-tile-image">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                          />
                        ) : (
                          <span>No image</span>
                        )}
                      </div>

                      <div className="admin-product-tile-info">
                        <h3>{product.name}</h3>

                        <div className="admin-product-tile-meta">
                          <strong>₹{product.price}</strong>
                          <span>Stock: {product.stock}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : visibleProducts.length > 0 ? (
                <div className="admin-product-grid">
                  {visibleProducts.map((product) => (
                    <Link
                      key={product.id}
                      to={`/admin/products/${product.id}`}
                      className="admin-product-tile"
                    >
                      <div className="admin-product-tile-image">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                          />
                        ) : (
                          <span>No image</span>
                        )}
                      </div>

                      <div className="admin-product-tile-info">
                        <h3>{product.name}</h3>

                        <div className="admin-product-tile-meta">
                          <strong>
                            ₹{product.price}
                          </strong>

                          <span>
                            Stock: {product.stock}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="empty-category">
                  No {category.title.toLowerCase()} products yet.
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default Products;
