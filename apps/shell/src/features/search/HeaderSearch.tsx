import { memo } from "react";
import { Button, SearchInput } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";
import { prefetchOnIntent } from "@/libs/remote-loaders.ts";
import { SearchAutocompleteDropdown } from "@/components/SearchAutocompleteDropdown.tsx";
import { useSearchAutocomplete } from "./useSearchAutocomplete.ts";

export const HeaderSearch = memo(function HeaderSearch() {
  const {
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
  } = useSearchAutocomplete();

  const isQueryValid = searchQuery.trim().length >= 2;

  return (
    <form
      role="search"
      onSubmit={handleSearch}
      className="order-last basis-full md:order-none md:basis-auto md:flex-1 md:max-w-[500px] min-w-0 flex gap-2"
    >
      <div ref={searchContainerRef} className="relative flex-1 flex">
        <SearchInput
          id="q"
          name="q"
          autoComplete="off"
          spellCheck={false}
          placeholder="Tìm tai nghe, balo, áo thun…"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsDropdownOpen(true);
            setHighlightedIndex(-1);
          }}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          aria-label="Tìm sản phẩm"
          aria-expanded={isDropdownOpen && (hasSuggestions || isQueryValid)}
          aria-autocomplete="list"
          aria-controls="search-autocomplete-listbox"
          startAdornment={<Icon name="search" size={20} className="size-5" />}
        />
        {isDropdownOpen && isQueryValid && (
          <SearchAutocompleteDropdown
            categories={suggestions.categories}
            products={suggestions.products}
            highlightedIndex={highlightedIndex}
            onSelectCategory={handleSelectCategory}
            onSelectProduct={handleSelectProduct}
            onHoverItem={setHighlightedIndex}
            searchQuery={searchQuery.trim()}
            isLoading={isLoading}
          />
        )}
      </div>
      <Button type="submit" variant="primary" {...prefetchOnIntent("/search")}>
        Tìm kiếm
      </Button>
    </form>
  );
});
