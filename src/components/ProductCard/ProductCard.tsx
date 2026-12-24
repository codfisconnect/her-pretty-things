import React, { useState } from "react";
import { Heart, ShoppingBag, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "../../context/CartContext";
import type { Product } from "../../types/product";
import "./ProductCard.css";
import { optimizeCloudinaryImage } from "../../utils/cloudinary";

interface ProductCardProps {
  product: Product;
  imageOverride?: string;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, imageOverride }) => {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { cart, addToCart, updateQuantity, removeFromCart } = useCart();
  const [adding, setAdding] = useState(false);

  const isWishlisted = isInWishlist(product.id);
  const cartItem = cart?.items.find(
    (item) => item.productId === product.id && !item.isCustomizedScoop && !item.isByob,
  );
  const cartQuantity = cartItem?.quantity ?? 0;

  const hasDiscount = product.mrp !== undefined && product.mrp !== null && product.mrp > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.mrp! - product.price) / product.mrp!) * 100)
    : 0;

  const displayImage =
    imageOverride && imageOverride.trim().length > 0
      ? imageOverride
      : optimizeCloudinaryImage(product.image, 500);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      setAdding(true);
      await addToCart({
        productId: product.id,
        quantity: 1,
      });
      setTimeout(() => setAdding(false), 900);
    } catch (error) {
      console.error("Could not add product to cart:", error);
      setAdding(false);
    }
  };

  const handleDecreaseQuantity = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cartItem) return;

    if (cartItem.quantity <= 1) {
      await removeFromCart(cartItem.id);
      return;
    }

    await updateQuantity(cartItem.id, cartItem.quantity - 1);
  };

  const handleIncreaseQuantity = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cartItem || cartItem.quantity >= product.stock) return;
    await updateQuantity(cartItem.id, cartItem.quantity + 1);
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <article className="product-card">
      <div className="product-image-wrapper">
        <Link
          to={`/product/${product.id}`}
          className="product-image-link"
          aria-label={`View ${product.name}`}
        >
          {displayImage ? (
            <img
              src={displayImage}
              alt={product.name}
              className="product-image"
              width={500}
              height={625}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="product-image-fallback" aria-hidden="true" />
          )}
          {hasDiscount && (
            <span className="product-card-discount-badge">
              {discountPercent}% OFF
            </span>
          )}
        </Link>
      </div>

      <div className="product-info">
        <div className="product-category-row">
          <p className="product-category">{product.category}</p>

          <button
            type="button"
            className={`wishlist-button ${isWishlisted ? "is-wishlisted" : ""
              }`}
            aria-label={
              isWishlisted
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            onClick={handleWishlistClick}
          >
            <Heart
              size={15}
              fill={isWishlisted ? "currentColor" : "none"}
              color={isWishlisted ? "#db2777" : "currentColor"}
            />
          </button>
        </div>

        <h3 className="product-name">
          <Link to={`/product/${product.id}`}>
            {product.name}
          </Link>
        </h3>

        <div className="product-bottom">
          <div className="product-pricing">
            <span className="product-price">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            {hasDiscount && (
              <span className="product-mrp-price">
                ₹{product.mrp!.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          {product.stock <= 0 ? (
            <button
              type="button"
              className="add-cart-button out-of-stock"
              aria-label={`${product.name} is out of stock`}
              disabled
            >
              <span>Out</span>
            </button>
          ) : cartItem ? (
            <div
              className="product-card-quantity-control"
              role="group"
              aria-label={`${product.name} quantity in cart: ${cartQuantity}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <button
                type="button"
                className="product-card-quantity-button"
                onClick={handleDecreaseQuantity}
                aria-label={cartQuantity === 1 ? `Remove ${product.name} from cart` : `Decrease ${product.name} quantity`}
              >
                −
              </button>
              <span className="product-card-quantity-value" aria-live="polite">
                {cartQuantity}
              </span>
              <button
                type="button"
                className="product-card-quantity-button"
                onClick={handleIncreaseQuantity}
                disabled={cartQuantity >= product.stock}
                aria-label={`Increase ${product.name} quantity`}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={`add-cart-button ${adding ? "added" : ""}`}
              aria-label={`Add ${product.name} to cart`}
              onClick={handleAddToCart}
              disabled={adding}
            >
              {adding ? (
                <>
                  <Check size={13} />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag size={13} />
                  <span>Add</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;