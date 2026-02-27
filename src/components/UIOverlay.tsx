import { useState, useRef, useEffect } from "react";
import { getCountryName, searchCountries, type CountrySearchResult } from "../data/countryNames.ts";

interface UIOverlayProps {
  selectedCountryId: string | null;
  onSelectCountry: (countryId: string | null) => void;
}

export default function UIOverlay({ selectedCountryId, onSelectCountry }: UIOverlayProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CountrySearchResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.length >= 1) {
      setResults(searchCountries(query));
      setShowDropdown(true);
    } else {
      setResults([]);
      setShowDropdown(false);
    }
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (country: CountrySearchResult) => {
    onSelectCountry(country.id);
    setQuery(country.name);
    setShowDropdown(false);
  };

  const handleClear = () => {
    setQuery("");
    onSelectCountry(null);
    setShowDropdown(false);
  };

  const selectedName = selectedCountryId
    ? getCountryName(selectedCountryId)
    : null;

  return (
    <div className="ui-overlay">
      <div className="search-container">
        <div className="search-bar">
          <svg
            className="search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            id="search-country"
            type="text"
            className="search-input"
            placeholder="Search for a country, region or language"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => query.length >= 1 && setShowDropdown(true)}
          />
          {(query || selectedCountryId) && (
            <button
              className="search-clear"
              onClick={handleClear}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        {showDropdown && results.length > 0 && (
          <div className="search-dropdown" ref={dropdownRef}>
            {results.map((country) => (
              <button
                key={country.id}
                className={`search-result ${country.id === selectedCountryId ? "active" : ""}`}
                onClick={() => handleSelect(country)}
              >
                <span className="search-result-name">{country.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedCountryId && selectedName && (
        <div className="selected-indicator">
          <div className="selected-dot" />
          <span className="selected-name">{selectedName}</span>
          <button className="selected-close" onClick={handleClear}>
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
