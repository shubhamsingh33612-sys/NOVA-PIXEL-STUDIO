import type { RoutePath } from '../../types/platform';
import type { ToolCategory, ToolMetadata, ToolModuleDefinition } from '../../types/tool';

export interface ToolFilterOptions {
  readonly category?: ToolCategory | 'all';
  readonly query?: string;
}

class ToolRegistry {
  private readonly modulesById = new Map<string, ToolModuleDefinition>();
  private readonly idByRoute = new Map<RoutePath, string>();

  public register(definition: ToolModuleDefinition): void {
    const { id, route, name } = definition.metadata;

    if (!id.trim()) {
      throw new Error(`Cannot register tool "${name}" without a valid id.`);
    }
    if (this.modulesById.has(id)) {
      throw new Error(`Tool with id "${id}" is already registered.`);
    }
    const existingRouteOwner = this.idByRoute.get(route);
    if (existingRouteOwner) {
      throw new Error(
        `Route "${route}" is already claimed by tool "${existingRouteOwner}". Cannot register "${id}".`
      );
    }

    this.modulesById.set(id, definition);
    this.idByRoute.set(route, id);
  }

  public has(id: string): boolean {
    return this.modulesById.has(id);
  }

  public getDefinitionById(id: string): ToolModuleDefinition | undefined {
    return this.modulesById.get(id);
  }

  public getDefinitionByRoute(route: RoutePath): ToolModuleDefinition | undefined {
    const id = this.idByRoute.get(route);
    return id ? this.modulesById.get(id) : undefined;
  }

  public getMetadataById(id: string): ToolMetadata | undefined {
    return this.modulesById.get(id)?.metadata;
  }

  public listDefinitions(): readonly ToolModuleDefinition[] {
    return Array.from(this.modulesById.values());
  }

  public listMetadata(filter?: ToolFilterOptions): readonly ToolMetadata[] {
    const all = Array.from(this.modulesById.values(), (entry) => entry.metadata);
    if (!filter) {
      return all;
    }

    const category = filter.category ?? 'all';
    const query = (filter.query ?? '').trim().toLowerCase();

    return all.filter((meta) => {
      if (category !== 'all' && meta.category !== category) {
        return false;
      }
      if (!query) {
        return true;
      }
      const haystack = [
        meta.name,
        meta.tagline,
        meta.description,
        meta.categoryLabel,
        ...meta.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  public getRelatedTools(tool: ToolMetadata): readonly ToolMetadata[] {
    return tool.relatedToolIds
      .map((id) => this.getMetadataById(id))
      .filter((entry): entry is ToolMetadata => entry !== undefined);
  }

  public getCategories(): readonly { id: ToolCategory; label: string; count: number }[] {
    const map = new Map<ToolCategory, { id: ToolCategory; label: string; count: number }>();
    for (const def of this.modulesById.values()) {
      const { category, categoryLabel } = def.metadata;
      const existing = map.get(category);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(category, { id: category, label: categoryLabel, count: 1 });
      }
    }
    return Array.from(map.values());
  }

  public size(): number {
    return this.modulesById.size;
  }
}

export const toolRegistry = new ToolRegistry();
