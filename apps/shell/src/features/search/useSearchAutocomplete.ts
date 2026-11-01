import {
  useState,
  useRef,
  useEffect,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { useProductSuggest } from "./useProductSuggest.ts";
import type { CategorySuggestItem, ProductSuggestPreview } from "./types.ts";

export function useSearchAutocomplete() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  // 1. Đồng bộ 2 chiều URL Param `q` khi ở trang /search (Render-time state adjustment)
  const urlQ =
    location.pathname === "/search" ? searchParams.get("q") || "" : "";
  const [searchQuery, setSearchQuery] = useState(urlQ);
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);

  if (prevUrlQ !== urlQ) {
    setPrevUrlQ(urlQ);
    setSearchQuery(urlQ);
  }

  // 2. Trạng thái đóng/mở dropdown & highlight index
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [prevLocationKey, setPrevLocationKey] = useState(
    location.pathname + location.search,
  );
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Đóng dropdown khi chuyển trang/URL
  const currentLocationKey = location.pathname + location.search;
  if (prevLocationKey !== currentLocationKey) {
    setPrevLocationKey(currentLocationKey);
    setIsDropdownOpen(false);
    setHighlightedIndex(-1);
  }

  // 3. Data query hook
  const { suggestions, hasSuggestions, isLoading } = useProductSuggest(
    searchQuery,
    { enabled: isDropdownOpen },
  );

  const totalSuggestItems =
    suggestions.categories.length + suggestions.products.length;

  // 4. Lắng nghe click outside để tự động đóng dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // 5. Handlers điều hướng
  const handleSelectCategory = (cat: CategorySuggestItem) => {
    setIsDropdownOpen(false);
    const trimmed = searchQuery.trim();
    const queryPart = trimmed ? `q=${encodeURIComponent(trimmed)}&` : "";
    navigate(
      `/search?${queryPart}category=${encodeURIComponent(cat.id || cat.name)}`,
    );
  };

  const handleSelectProduct = (prod: ProductSuggestPreview) => {
    setIsDropdownOpen(false);
    navigate(`/products/${prod.id}`);
  };

  // 6. Điều hướng bàn phím (ArrowDown, ArrowUp, Escape, Enter)
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isDropdownOpen) {
        if (searchQuery.trim().length >= 2) setIsDropdownOpen(true);
        return;
      }
      if (totalSuggestItems > 0) {
        setHighlightedIndex((prev) =>
          prev < totalSuggestItems - 1 ? prev + 1 : 0,
        );
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (isDropdownOpen && totalSuggestItems > 0) {
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
      }
    } else if (e.key === "Escape") {
      setIsDropdownOpen(false);
      setHighlightedIndex(-1);
    } else if (e.key === "Enter") {
      if (isDropdownOpen && highlightedIndex >= 0) {
        e.preventDefault();
        if (highlightedIndex < suggestions.categories.length) {
          const cat = suggestions.categories[highlightedIndex];
          if (cat) handleSelectCategory(cat);
        } else {
          const prod =
            suggestions.products[
              highlightedIndex - suggestions.categories.length
            ];
          if (prod) handleSelectProduct(prod);
        }
      } else {
        setIsDropdownOpen(false);
      }
    }
  };

  // 7. Submit form thông thường
  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setIsDropdownOpen(false);
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else if (location.pathname === "/search") {
      navigate("/search");
    }
  };

  const handleFocus = () => {
    if (searchQuery.trim().length >= 2) {
      setIsDropdownOpen(true);
    }
  };

  return {
    searchQuery,
    setSearchQuery,
    isDropdownOpen,
    setIsDropdownOpen,
    highlightedIndex,
    setHighlightedIndex,
    searchContainerRef,
    suggestions,
    hasSuggestions,
    isLoading,
    handleSearch,
    handleKeyDown,
    handleSelectCategory,
    handleSelectProduct,
    handleFocus,
  };
}
