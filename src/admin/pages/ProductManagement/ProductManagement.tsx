import "./ProductManagement.css";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, Edit3, Trash2 } from "lucide-react";
import { getProductById } from "../../../services/productService";
import { apiRequest } from "../../../services/api";
import type { Product } from "../../../types/product";

function ProductManagement() {
  const { productId } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [copiedField, setCopiedField] = useState<"productId" | "sku" | null>(
    null,
  );

  useEffect(() => {
    if (!productId) return;

    getProductById(productId)
      .then(setProduct)
      .catch((err) => {
        console.error(err);
        setError("Could not load product.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [productId]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    if (product.images?.length) return product.images;
    return product.image ? [product.image] : [];
  }, [product]);

  useEffect(() => {
    if (selectedImageIndex >= galleryImages.length && galleryImages.length > 0) {
      setSelectedImageIndex(0);
    }
  }, [galleryImages.length, selectedImageIndex]);

  async function handleCopy(
    field: "productId" | "sku",
    value: string | undefined,
  ) {
    if (!value || !navigator.clipboard) return;

    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch (err) {
      console.error("Could not copy value:", err);
    }
  }

  function showPreviousImage() {
    if (galleryImages.length <= 1) return;

    setSelectedImageIndex((currentIndex) =>
      currentIndex === 0 ? galleryImages.length - 1 : currentIndex - 1,
    );
  }

  function showNextImage() {
    if (galleryImages.length <= 1) return;

    setSelectedImageIndex((currentIndex) =>
      currentIndex === galleryImages.length - 1 ? 0 : currentIndex + 1,
    );
  }

  async function handleDelete() {
    if (!productId || !product) return;

    const confirmed = window.confirm(
      `Are you sure you want to remove "${product.name}"?`,
    );

    if (!confirmed) return;

    try {
      setDeleting(true);

      await apiRequest(`/admin/products/${encodeURIComponent(productId)}`, {
        method: "DELETE",
      });

      navigate("/admin/products");
    } catch (err) {
      console.error(err);
      setError("Could not delete product.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-page">
        <div className="products-loading">Loading product...</div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="admin-page">
        <div className="products-error">{error || "Product not found."}</div>

        <Link to="/admin/products" className="product-back-button">
          <ArrowLeft size={17} />
          Back to Products
        </Link>
      </div>
    );
  }

  const discountPercent =
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : null;

  const primaryImage = galleryImages[selectedImageIndex];

  return (
    <div className="admin-page product-management-page">
      <Link to="/admin/products" className="product-back-button">
        <ArrowLeft size={17} />
        <span>Back to Products</span>
      </Link>

      <div className="product-management-card">
        <section className="product-management-gallery" aria-label="Product images">
          <div className="product-management-primary-image">
            {primaryImage ? (
              <>
                <button
                  type="button"
                  className="product-management-primary-image-button"
                  onClick={() => setShowImagePreview(true)}
                  aria-label="Open larger product image"
                >
                  <img src={primaryImage} alt={product.name} />
                </button>

                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="product-management-gallery-arrow product-management-gallery-arrow-left"
                      onClick={showPreviousImage}
                      aria-label="Previous product image"
                    >
                      ‹
                    </button>

                    <button
                      type="button"
                      className="product-management-gallery-arrow product-management-gallery-arrow-right"
                      onClick={showNextImage}
                      aria-label="Next product image"
                    >
                      ›
                    </button>
                  </>
                )}

                <span className="product-management-image-counter">
                  {selectedImageIndex + 1} / {galleryImages.length}
                </span>
              </>
            ) : (
              <span className="product-management-no-image">No image</span>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div
              className="product-management-thumbnails"
              aria-label="Image thumbnails"
            >
              {galleryImages.map((image, index) => (
                <button
                  type="button"
                  className={`product-management-thumbnail ${
                    selectedImageIndex === index ? "active" : ""
                  }`}
                  key={`${image}-${index}`}
                  onClick={() => setSelectedImageIndex(index)}
                  aria-label={`Show product image ${index + 1}`}
                  aria-current={selectedImageIndex === index}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="product-management-content">
          <span className="product-management-category">
            {product.category}
          </span>

          <h1>{product.name}</h1>

          <div className="product-management-price-row">
            <div className="product-management-price">₹{product.price}</div>

            {product.mrp && product.mrp > product.price && (
              <div className="product-management-mrp">MRP ₹{product.mrp}</div>
            )}

            {discountPercent !== null && (
              <span className="product-management-discount">
                {discountPercent}% OFF
              </span>
            )}
          </div>

          <div className="product-management-details-card">
            <div className="product-management-detail-row">
              <span>Stock</span>
              <strong>{product.stock}</strong>
            </div>

            <div className="product-management-detail-row product-management-copy-row">
              <span>Product ID</span>
              <div className="product-management-copy-value">
                <strong title={product.id}>{product.id}</strong>
                <button
                  type="button"
                  className="product-management-copy-button"
                  onClick={() => handleCopy("productId", product.id)}
                  aria-label="Copy product ID"
                  title="Copy product ID"
                >
                  {copiedField === "productId" ? (
                    <Check size={15} />
                  ) : (
                    <Copy size={15} />
                  )}
                  <span>{copiedField === "productId" ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            {product.sku && (
              <div className="product-management-detail-row product-management-copy-row">
                <span>SKU</span>
                <div className="product-management-copy-value">
                  <strong>{product.sku}</strong>
                  <button
                    type="button"
                    className="product-management-copy-button"
                    onClick={() => handleCopy("sku", product.sku)}
                    aria-label="Copy SKU"
                    title="Copy SKU"
                  >
                    {copiedField === "sku" ? (
                      <Check size={15} />
                    ) : (
                      <Copy size={15} />
                    )}
                    <span>{copiedField === "sku" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="product-management-detail-row">
              <span>Category</span>
              <strong>{product.category}</strong>
            </div>

            <div className="product-management-detail-row">
              <span>BYOB Eligible</span>
              <strong>{product.byobEligible ? "Yes" : "No"}</strong>
            </div>
          </div>

          <div className="product-management-description">
            <h3>Description</h3>
            <p>{product.description || "No description available."}</p>
          </div>

          <div className="product-management-actions">
            <Link
              to={`/admin/products/${product.id}/edit`}
              className="product-edit-button"
            >
              <Edit3 size={17} />
              Edit Product
            </Link>

            <button
              type="button"
              className="product-delete-button"
              onClick={handleDelete}
              disabled={deleting}
            >
              <Trash2 size={17} />
              {deleting ? "Deleting..." : "Delete Product"}
            </button>
          </div>
        </div>
      </div>

      {showImagePreview && primaryImage && (
        <div
          className="product-image-preview-overlay"
          onClick={() => setShowImagePreview(false)}
        >
          <div
            className="product-image-preview-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="product-image-preview-close"
              onClick={() => setShowImagePreview(false)}
              aria-label="Close image preview"
            >
              ×
            </button>

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  className="product-image-preview-arrow product-image-preview-arrow-left"
                  onClick={showPreviousImage}
                  aria-label="Previous image"
                >
                  ‹
                </button>

                <button
                  type="button"
                  className="product-image-preview-arrow product-image-preview-arrow-right"
                  onClick={showNextImage}
                  aria-label="Next image"
                >
                  ›
                </button>
              </>
            )}

            <img
              className="product-image-preview-large"
              src={primaryImage}
              alt={product.name}
            />

            <div className="product-image-preview-counter">
              {selectedImageIndex + 1} / {galleryImages.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductManagement;
