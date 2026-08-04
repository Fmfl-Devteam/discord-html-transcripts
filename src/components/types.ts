export interface ComponentBase {
    type: number;
    id?: number;
}

export interface ActionRowNode extends ComponentBase {
    kind: "action-row";
    components: ComponentNode[];
}

export interface ComponentEmoji {
    id?: string;
    name?: string;
    animated: boolean;
}

export interface ButtonNode extends ComponentBase {
    kind: "button";
    style: number;
    label?: string;
    emoji?: ComponentEmoji;
    disabled: boolean;
    url?: string;
    customId?: string;
    skuId?: string;
}

export interface SelectOptionNode {
    label: string;
    value: string;
    description?: string;
    emoji?: ComponentEmoji;
    default: boolean;
}

export interface SelectDefaultNode {
    id: string;
    type: string;
}

export interface SelectNode extends ComponentBase {
    kind: "select";
    selectType: "string" | "user" | "role" | "mentionable" | "channel";
    placeholder?: string;
    minValues: number;
    maxValues: number;
    disabled: boolean;
    customId?: string;
    options: SelectOptionNode[];
    defaults: SelectDefaultNode[];
    channelTypes: number[];
}

export interface ContainerNode extends ComponentBase {
    kind: "container";
    components: ComponentNode[];
    accentColor?: number;
    spoiler: boolean;
}

export interface TextDisplayNode extends ComponentBase {
    kind: "text-display";
    content: string;
}

export interface SectionNode extends ComponentBase {
    kind: "section";
    components: TextDisplayNode[];
    accessory: ComponentNode;
}

export interface ThumbnailNode extends ComponentBase {
    kind: "thumbnail";
    url: string;
    description?: string;
    spoiler: boolean;
}

export interface MediaGalleryItemNode {
    url: string;
    description?: string;
    spoiler: boolean;
}

export interface MediaGalleryNode extends ComponentBase {
    kind: "media-gallery";
    items: MediaGalleryItemNode[];
}

export interface FileNode extends ComponentBase {
    kind: "file";
    url: string;
    name?: string;
    size?: number;
    spoiler: boolean;
}

export interface SeparatorNode extends ComponentBase {
    kind: "separator";
    divider: boolean;
    spacing: 1 | 2;
}

export interface UnknownNode extends ComponentBase {
    kind: "unknown";
}

export type ComponentNode =
    | ActionRowNode
    | ButtonNode
    | SelectNode
    | ContainerNode
    | TextDisplayNode
    | SectionNode
    | ThumbnailNode
    | MediaGalleryNode
    | FileNode
    | SeparatorNode
    | UnknownNode;

export function isButtonNode(node: ComponentNode): node is ButtonNode {
    return node.kind === "button";
}

export function isThumbnailNode(node: ComponentNode): node is ThumbnailNode {
    return node.kind === "thumbnail";
}
