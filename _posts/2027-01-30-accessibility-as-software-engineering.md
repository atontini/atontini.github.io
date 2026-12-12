---
title: "Accessibility Is a Software Engineering Problem"
description: "Treating accessibility as a system requirement through semantic HTML, keyboard interaction, visual contrast and regression testing."
date: 2027-01-30 08:45:00 +0100
categories: [web, accessibility, software-engineering]
tags: [accessibility, WCAG, HTML, usability, testing]
---

When working on the documentation and website of an open-source project, it is easy to concentrate on the information being presented and overlook how visitors interact with it.

A documentation page can contain the correct instructions and still be difficult to use with a keyboard, a screen reader or a narrow viewport. A visual redesign can improve the appearance of a website while introducing regressions in navigation or contrast.

I want to approach accessibility as a software engineering requirement rather than a final visual adjustment. This article describes the practices I would use to evaluate a documentation website, including my own projects. It is not a report of a completed accessibility audit.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## Prefer native semantics

HTML elements communicate information about the purpose of an interface. A button is an interactive control. A link navigates to another resource. A heading describes document structure.

Recreating these elements with generic containers requires additional work to reproduce their behavior and expose their semantics to assistive technologies.

For example, a disclosure can often use native HTML:

```html
<details>
  <summary>Installation requirements</summary>
  <p>Install the supported Rust toolchain before building.</p>
</details>
```

The native element provides a useful starting point for interaction and accessibility. Styling and browser differences still require testing.

The table of contents in this blog uses the same basic disclosure pattern. The structure of the document remains important regardless of how the disclosure is presented.

## Treat keyboard interaction as a functional requirement

A visitor should be able to navigate links and operate controls using a keyboard. Focus needs to remain visible and follow an order that makes sense relative to the content.

I would begin testing a documentation page without a mouse. Can I reach the navigation, find the main content, open a disclosure and activate a link? Does a menu unexpectedly trap focus? Does a sticky header obscure the focused element?

These are functional questions rather than subjective assessments of visual design.

Custom controls deserve particular attention because they can introduce interactions that native elements already handle. When a custom implementation is necessary, its keyboard and focus behavior should be part of the acceptance criteria.

## Evaluate visual information in both themes

Dark and light themes introduce separate color combinations. A text color that works against one background may fail against another. Hover, focus, selected and disabled states can introduce further combinations.

The [Web Content Accessibility Guidelines](https://www.w3.org/TR/WCAG22/) provide measurable contrast requirements. At Level AA, ordinary text generally needs a contrast ratio of at least 4.5:1 and large text at least 3:1, subject to the criterion's exceptions. Relevant graphical objects and user interface components also have non-text contrast requirements.

Color alone should not communicate whether a command succeeded, a feature is unavailable or an option is selected. Text labels, shapes and other cues can communicate the same information independently.

These requirements are useful inputs to a design system. Shared color tokens and consistent component states make it easier to prevent the same contrast problem from appearing on several pages.

## Preserve meaning when the layout changes

A documentation website should remain usable when the viewport becomes narrow or text is enlarged. Navigation, tables and code examples can create difficulties if their layouts assume a fixed desktop width.

I would check whether prose reflows without unnecessary horizontal scrolling, whether controls remain reachable and whether code blocks can be inspected without affecting the width of the entire page.

A wide table or code example may legitimately need two-dimensional scrolling. That does not justify forcing the surrounding prose to use the same fixed width.

Responsive behavior should preserve the hierarchy of the content rather than merely reduce its visual size.

## Combine automated and manual verification

Automated accessibility checks can identify issues such as missing accessible names, invalid ARIA attributes and certain contrast failures. They cannot establish that every interaction is understandable or that every document is usable with assistive technology.

I would combine automated checks in CI with a small manual test matrix.

| Check | Verification method |
| --- | --- |
| Semantic structure and accessible names | Automated scan and markup inspection |
| Keyboard navigation and visible focus | Manual keyboard test |
| Text and control contrast | Contrast measurement in both themes |
| Reflow and zoom | Browser viewport and zoom testing |
| Screen reader interaction | Representative manual tasks |

The [axe-core](https://github.com/dequelabs/axe-core) project provides an example of a tool that can be integrated into automated browser tests. Passing its checks is useful evidence, but it does not by itself establish WCAG conformance.

## Conclusion

Accessibility affects the behavior of a website, the structure of its content and the contracts of its components. Those properties can be considered during design, implementation and testing rather than after publication.

For an open-source project, documentation is part of the interface through which people discover, install and understand the software. Improving that interface deserves the same attention to correctness and regression prevention as improving the code itself.

## References

- [Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)
- [W3C Web Accessibility Initiative](https://www.w3.org/WAI/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- [axe-core](https://github.com/dequelabs/axe-core)
