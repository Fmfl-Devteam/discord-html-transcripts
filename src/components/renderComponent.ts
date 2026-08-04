import { renderActionRow } from "./renderActionRow.js";
import { renderButton } from "./renderButton.js";
import { renderContainer } from "./renderContainer.js";
import type { ComponentRenderContext } from "./renderContext.js";
import { renderFile } from "./renderFile.js";
import { renderMediaGallery } from "./renderMediaGallery.js";
import { renderSection } from "./renderSection.js";
import { renderSelectMenu } from "./renderSelectMenu.js";
import { renderSeparator } from "./renderSeparator.js";
import { renderTextDisplay } from "./renderTextDisplay.js";
import { renderThumbnail } from "./renderThumbnail.js";
import { renderUnknownComponent } from "./renderUnknownComponent.js";
import type { ComponentNode } from "./types.js";

function assertNever(value: never): never {
    throw new TypeError(`Unreachable component kind: ${JSON.stringify(value)}`);
}

export function renderComponent(component: ComponentNode, context: ComponentRenderContext): string {
    switch (component.kind) {
        case "action-row":
            return renderActionRow(component, context);
        case "button":
            return renderButton(component);
        case "select":
            return renderSelectMenu(component, context);
        case "container":
            return renderContainer(component, context);
        case "text-display":
            return renderTextDisplay(component, context);
        case "section":
            return renderSection(component, context);
        case "thumbnail":
            return renderThumbnail(component, context);
        case "media-gallery":
            return renderMediaGallery(component, context);
        case "file":
            return renderFile(component, context);
        case "separator":
            return renderSeparator(component);
        case "unknown":
            return renderUnknownComponent(component);
        default:
            return assertNever(component);
    }
}
