import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toolRegistry } from '../core/registry/toolRegistry';
import { Button } from '../shared/components/Button';
import { SectionHeader } from '../shared/components/SectionHeader';
import { Surface } from '../shared/components/Surface';
import { ToolCard } from '../shared/components/ToolCard';
import type { RoutePath } from '../types/platform';
import type { ToolCategory } from '../types/tool';

interface AllToolsPageProps {
  readonly onNavigate: (route: RoutePath) => void;
}

export default function AllToolsPage({ onNavigate }: AllToolsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => toolRegistry.getCategories(), []);
  const totalCount = toolRegistry.size();
  const filteredTools = useMemo(
    () => toolRegistry.listMetadata({ category: selectedCategory, query: searchQuery }),
    [selectedCategory, searchQuery]
  );

  const hasActiveFilter = selectedCategory !== 'all' || searchQuery.trim().length > 0;

  const handleReset = () => {
    setSelectedCategory('all');
    setSearchQuery('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <SectionHeader
        indexLabel="Directory"
        title="All Tool Modules"
        description="Browse every module registered in the central Tool Registry. Filter by workflow category or search by name and capability."
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div
          role="tablist"
          aria-label="Filter tools by category"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              selectedCategory === 'all'
                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#60A5FA]'
            }`}
          >
            All ({totalCount})
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#2563EB] border-[#2563EB] text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#60A5FA]'
                }`}
              >
                {cat.label} ({cat.count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools or formats…"
            aria-label="Search tool modules"
            className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {filteredTools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onOpen={onNavigate} />
          ))}
        </div>
      ) : (
        <Surface padding="lg" className="text-center space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            No matching tool modules
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No registered modules matched your current category or search filter.
          </p>
          {hasActiveFilter && (
            <div className="pt-1">
              <Button variant="secondary" onClick={handleReset}>
                Reset filters
              </Button>
            </div>
          )}
        </Surface>
      )}
    </div>
  );
}
