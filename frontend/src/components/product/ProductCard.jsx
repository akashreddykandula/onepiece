import { useEffect, useRef, useState } from "react";

import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiHeart,
  FiShoppingBag,
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { useCart, useWishlist } from "@hooks/index";
import {
  formatPrice,
  getDiscount,
  productEnquiryMessage,
  openWhatsApp,
} from "@utils/helpers";

export default function ProductCard({ product, index = 0 }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [selectedColor, setSelectedColor] = useState(null);
  const [quickAdded, setQuickAdded] = useState(false);
  const [showSizeOptions, setShowSizeOptions] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");

  // Touch swipe references
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const swipeTriggered = useRef(false);

  // Reset image when product changes
  useEffect(() => {
    setActiveImageIdx(0);
  }, [product?._id]);

  if (!product) return null;

  // Product images
  const images = product.images || [];

  const orderedImages = [
    ...images.filter((img) => img.isPrimary),
    ...images.filter((img) => !img.isPrimary),
  ];
  // Automatically change product images every 3 seconds
  useEffect(() => {
    if (orderedImages.length <= 1) return;

    const interval = setInterval(() => {
      setActiveImageIdx((prev) => (prev + 1) % orderedImages.length);
    }, 8000);

    return () => clearInterval(interval);
  }, [product?._id, orderedImages.length]);

  const primary = orderedImages[0]?.url || "";
  const currentImg = orderedImages[activeImageIdx]?.url || primary;

  const discount = getDiscount(product.price, product.comparePrice);
  const wishlisted = isWishlisted(product._id);

  // Quick Add
  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!product.isInStock) return;

    setShowSizeOptions(true);
  };

  const confirmQuickAdd = (e, size) => {
    e.preventDefault();
    e.stopPropagation();

    addToCart({
      _id: product._id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: primary,
      size,
      color: selectedColor?.name || product.colors?.[0]?.name || "",
      colorHex: selectedColor?.hex || product.colors?.[0]?.hex || "",
    });

    setSelectedSize(size);
    setShowSizeOptions(false);
    setQuickAdded(true);

    setTimeout(() => setQuickAdded(false), 1800);
  };

  // Wishlist
  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();

    toggleWishlist(product._id, product.name);
  };

  // WhatsApp
  const handleWhatsApp = (e) => {
    e.preventDefault();
    e.stopPropagation();

    openWhatsApp(productEnquiryMessage(product));
  };

  // Previous image
  const handlePrevImage = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (orderedImages.length <= 1) return;

    setActiveImageIdx((prev) =>
      prev === 0 ? orderedImages.length - 1 : prev - 1,
    );
  };

  // Next image
  const handleNextImage = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (orderedImages.length <= 1) return;

    setActiveImageIdx((prev) => (prev + 1) % orderedImages.length);
  };

  // Mobile touch start
  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;

    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    swipeTriggered.current = false;
  };

  // Mobile touch end
  const handleTouchEnd = (e) => {
    if (!touchStartX.current || orderedImages.length <= 1) {
      return;
    }

    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;

    const differenceX = touchStartX.current - touchEndX;
    const differenceY = touchStartY.current - touchEndY;

    // Reset touch coordinates
    touchStartX.current = 0;
    touchStartY.current = 0;

    // Ignore vertical scrolling
    if (Math.abs(differenceY) > Math.abs(differenceX)) {
      return;
    }

    // Ignore small movements
    if (Math.abs(differenceX) < 45) {
      return;
    }

    swipeTriggered.current = true;

    // Swipe left = next image
    if (differenceX > 0) {
      setActiveImageIdx((prev) => (prev + 1) % orderedImages.length);
    } else {
      // Swipe right = previous image
      setActiveImageIdx((prev) =>
        prev === 0 ? orderedImages.length - 1 : prev - 1,
      );
    }
  };

  // Prevent product navigation after a swipe
  const handleImageClickCapture = (e) => {
    if (swipeTriggered.current) {
      e.preventDefault();
      e.stopPropagation();
      swipeTriggered.current = false;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10px" }}
      transition={{ duration: 0.3, delay: index * 0.03 }}
      className="group relative flex flex-col w-full rounded-xl bg-white border border-gray-100/80 shadow-xs hover:shadow-lg transition-all duration-300 overflow-hidden"
    >
      {/* Product Image Container */}
      <div
        className="relative aspect-[3/4] w-full overflow-hidden bg-gray-50"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <Link
          to={`/product/${product.slug}`}
          className="block w-full h-full"
          onClickCapture={handleImageClickCapture}
        >
          <div
            className="relative w-full h-full overflow-hidden touch-pan-y select-none"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={`${product._id}-${activeImageIdx}`}
                src={currentImg}
                alt={product.name}
                loading="lazy"
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover object-center"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{
                  duration: 0.4,
                  ease: [0.4, 0, 0.2, 1],
                }}
              />
            </AnimatePresence>
          </div>
        </Link>

        {/* Desktop Image Navigation Arrows */}
        {/* Desktop Image Navigation Arrows (hidden on mobile, no background) */}
        <AnimatePresence>
          {orderedImages.length > 1 && isHovered && (
            <div className="hidden md:flex absolute inset-x-2 top-1/2 -translate-y-1/2 justify-between pointer-events-none z-20">
              <motion.button
                type="button"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                onClick={handlePrevImage}
                aria-label="Previous image"
                className="pointer-events-auto flex items-center justify-center w-9 h-9 bg-transparent text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] hover:scale-110 active:scale-95 transition-all"
              >
                <FiArrowLeft size={22} strokeWidth={2.25} />
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                onClick={handleNextImage}
                aria-label="Next image"
                className="pointer-events-auto flex items-center justify-center w-9 h-9 bg-transparent text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] hover:scale-110 active:scale-95 transition-all"
              >
                <FiArrowRight size={22} strokeWidth={2.25} />
              </motion.button>
            </div>
          )}
        </AnimatePresence>

        {/* Pagination Dots */}
        {orderedImages.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 z-20 pointer-events-none">
            {orderedImages.slice(0, 5).map((_, idx) => (
              <span
                key={idx}
                className={`h-1 rounded-full transition-all duration-300 ${
                  activeImageIdx === idx
                    ? "w-3 bg-white shadow-xs"
                    : "w-1 bg-white/60"
                }`}
              />
            ))}
          </div>
        )}

        {/* Status Badges */}
        {!product.isInStock ? (
          <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-gray-900/90 backdrop-blur-xs text-white text-[9px] font-bold uppercase tracking-wider">
            Sold Out
          </span>
        ) : product.isBestSeller || product.isNewArrival ? (
          <span
            className={`absolute top-2 left-2 z-10 px-2 py-0.5 rounded text-white text-[9px] font-bold uppercase tracking-wider backdrop-blur-xs ${
              product.isBestSeller ? "bg-amber-600/90" : "bg-brand-900/90"
            }`}
          >
            {product.isBestSeller ? "Best Seller" : "New"}
          </span>
        ) : null}

        {/* Quick Add Size Selection */}
        <div className="absolute inset-x-2 bottom-2 z-20">
          <AnimatePresence>
            {showSizeOptions ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-white rounded-xl shadow-xl p-3 border border-gray-200"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-gray-800">
                    Select Size
                  </span>

                  <button
                    type="button"
                    onClick={() => setShowSizeOptions(false)}
                    className="text-gray-400 hover:text-red-500 text-sm"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(product.sizes || []).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={(e) => confirmQuickAdd(e, size)}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-700 hover:bg-brand-900 hover:text-white hover:border-brand-900 transition-all"
                    >
                      {size}
                    </button>
                  ))}
                </div>

                {(!product.sizes || product.sizes.length === 0) && (
                  <p className="text-xs text-gray-500">
                    No sizes available. Please open product details.
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={handleQuickAdd}
                disabled={!product.isInStock}
                className={`w-full py-2 px-2 rounded-lg font-semibold text-[10px] sm:text-xs tracking-wider uppercase shadow-md flex items-center justify-center gap-1.5 transition-all ${
                  quickAdded
                    ? "bg-emerald-600 text-white"
                    : product.isInStock
                      ? "bg-brand-900 hover:bg-brand-800 text-white"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                }`}
              >
                {quickAdded ? (
                  <>
                    <FiCheck size={13} /> Added
                  </>
                ) : (
                  <>
                    <FiShoppingBag size={13} /> Quick Add
                  </>
                )}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Product Details */}
      <div className="p-2.5 sm:p-3 flex flex-col gap-1">
        {/* Brand */}
        <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
          {product.brand || "ONE PIECE"}
        </span>

        {/* Product Name */}
        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="text-xs sm:text-sm font-medium text-gray-800 line-clamp-1 group-hover:text-brand-900 transition-colors capitalize">
            {product.name}
          </h3>
        </Link>

        {/* Color Swatches */}
        {product.colors?.length > 1 && (
          <div className="flex items-center gap-1 my-0.5">
            {product.colors.slice(0, 4).map((color) => (
              <button
                key={color.name}
                type="button"
                title={color.name}
                onClick={() => setSelectedColor(color)}
                className={`w-2.5 h-2.5 rounded-full border border-black/10 transition-transform ${
                  selectedColor?.name === color.name
                    ? "scale-125 ring-1 ring-brand-900"
                    : "hover:scale-110"
                }`}
                style={{ backgroundColor: color.hex || "#ccc" }}
              />
            ))}
          </div>
        )}

        {/* Price and Actions */}
        <div className="mt-1 flex items-center justify-between gap-1 pt-1 border-t border-gray-100">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-xs sm:text-sm font-bold text-gray-900">
              {formatPrice(product.price)}
            </span>

            {product.comparePrice > product.price && (
              <span className="text-[10px] text-gray-400 line-through">
                {formatPrice(product.comparePrice)}
              </span>
            )}

            {discount > 0 && (
              <span className="text-[9px] font-bold text-brand-900">
                {discount}% OFF
              </span>
            )}
          </div>

          <div className="flex items-center gap-0.5">
            {/* Wishlist */}
            <button
              type="button"
              onClick={handleWishlist}
              aria-label="Wishlist"
              className={`p-1 rounded-full transition-colors ${
                wishlisted
                  ? "text-brand-900"
                  : "text-gray-400 hover:text-brand-900 hover:bg-brand-50"
              }`}
            >
              <FiHeart
                className="w-3.5 h-3.5"
                fill={wishlisted ? "currentColor" : "none"}
              />
            </button>

            {/* WhatsApp */}
            <button
              type="button"
              onClick={handleWhatsApp}
              aria-label="WhatsApp"
              className="p-1 rounded-full text-gray-400 hover:text-[#25D366] hover:bg-emerald-50 transition-colors"
            >
              <FaWhatsapp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
