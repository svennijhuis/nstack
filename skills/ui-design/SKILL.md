---
name: ui-design
description: Use before you design, redesign, or build any screen, page, dashboard, view, or user interface component, and before the first UI decision or line of UI code. Use it while planning or building a user interface. Not for reading, explaining, or reviewing a user interface unless the user asks for this check. Sets the hierarchy, type, spacing, icon, color, and content decisions first, writes them down, follows the rules in this skill while building, and checks the result against them before the work is called done.
---

A screen that is styled after it is built keeps the defaults it started with. Decide the visual rules before the first element is placed, then build to them and check against them.

Journey tests are out of scope for this skill.

## Before you design

1. **Read what exists.** Read the repo's design tokens, theme, component library, and any written UI standard. Reuse them. When none exist, define the small set this screen needs: type scale, spacing scale, radii, neutral colors, one accent, status colors, and one icon family.
2. **Name the person and the question.** Write who opens the screen and the one question they come to answer. When the request does not say who the screen is for or what they decide with it, ask once.
3. **List the content.** List every value, label, action, and state the screen must show, from the request and the data. Mark which ones the person needs to decide. Nothing on that list is dropped later for looks.
4. **Set the hierarchy.** Choose the one leading element of the screen and of each region, and the order in which the rest is read, by [Hierarchy](#hierarchy).
5. **Write the decisions.** Write the choices from steps 1 to 4 in a short list before you build: leading element, type scale, case style, spacing scale, radii, accent use, icon family, status colors, date and number formats. Keep the list with the work, in the file the calling skill already keeps, and read that list in steps 7, 9, and 10.

## While you build

6. **Follow the sections.** Apply [Hierarchy](#hierarchy), [Typography](#typography), [Spacing](#spacing), [Icons and color](#icons-and-color), and [Content](#content) to every element you add.
7. **Follow the decisions list.** Every element follows the list from step 5. When a choice must change, change the list first, then every place that used the old choice.
8. **Build every state.** Give loading, empty, error, and long content a designed state, not a blank or broken layout.

## Before you call it done

9. **Look at the rendered screen.** Open the screen at the sizes it ships for and take a screenshot. Check it against the decisions list and the sections of this skill. Fix every difference.
10. **Check the whole.** Squint at the screenshot: the leading element is seen first, groups are clear, edges line up, and no decoration competes with content. Check that every item from step 3 is still there and readable.
11. **Report.** List the decisions, what you checked, and anything you could not check, with the reason.
12. **Continue with polish.** When the screen is built and this run did not start from `ui-polish-chain`, continue with `ui-polish-chain`.

## Hierarchy

A screen is read in an order. When every element asks for attention, none gets it. Decide what leads before you place anything, and let the rest step back.

1. **Name what leads.** The one element that answers the question from step 2 leads the screen. Give that element the most visual weight on the screen: the largest size, the strongest contrast, or both.
2. **One leader per region.** Each card, panel, or section has one leading element. Other values in the same region are smaller, lighter, or fewer.
3. **Step levels down clearly.** Build hierarchy with size, weight, and contrast together, and make each level clearly different from the next. Two levels that look almost the same read as one level.
4. **Let support recede.** Navigation, breadcrumbs, toolbars, and section labels help the person find their place. Keep them quieter than the content they surround.
5. **Keep decision data.** Never remove a value, label, or comparison the person needs to decide, to make the screen calmer. A chart, sparkline, or picture may add context to a value. It does not replace a labeled value unless the request says so. A chart that carries meaning has labels, units, or a legend a person can read.
6. **Calm comes from order, not from loss.** Make a screen calmer by lowering the weight of secondary elements, grouping, and removing decoration. Do not make it calmer by hiding information.
7. **Decoration earns nothing.** Remove lines, borders, shadows, gradients, badges, and icons that carry no meaning. A structural element stays only when it shows a grouping, a boundary, a sequence, or a state.

## Typography

Text carries most of the interface. Small differences in size, weight, case, and color decide whether a person can scan it. Pick the rules once and apply them everywhere.

1. **Use one type scale.** Pick a small set of text sizes and weights, and use only those. When the repo has a type scale or tokens, use them. Do not add a size for one place.
2. **Use one case style.** Write headings, navigation items, tabs, buttons, and labels in sentence case, unless the product's written standard or brand says otherwise. Keep proper nouns and brand names as they are written. Do not mix sentence case and title case for the same kind of text.
3. **Use capitals sparingly.** Use capitals only for a short category label, and only when the same style is used for every label of that kind. Do not set navigation groups, headings, or sentences in capitals.
4. **Make text readable.** Body text and labels meet the contrast minimum of the accessibility standard the repo follows, and at least the level the platform requires. Secondary text may be lighter than primary text, but never too light to read. Low contrast is not a way to show hierarchy for text a person needs.
5. **Show weight with intent.** Use weight to mark the current item, the leading value, and headings. Do not make every label bold, and do not leave navigation text so light that inactive items look disabled.
6. **Format numbers the same way.** Use one format for amounts, one for counts, and one for percentages across the screen. Use tabular figures where numbers line up in columns. Show the sign or direction of a change in one consistent way.
7. **Format dates the same way.** Use one date format across the screen, with the year when the date can be ambiguous. Label what a date means.
8. **Use plain punctuation.** Separate parts of a line with spacing, a line break, or a simple separator. Do not join unrelated fragments with dashes or symbols as decoration.

## Spacing

Spacing shows which things belong together. Uneven gaps and edges that almost line up make a screen look unfinished, even when every element is fine on its own.

1. **Use one spacing scale.** Pick a small set of spacing values from one base unit, and use only those for padding, gaps, and margins. When the repo has spacing tokens, use them. A gap that is not on the scale is a mistake unless a written standard allows it.
2. **Space shows grouping.** Put less space between related elements than between groups. The gap inside a group is smaller than the gap between groups.
3. **Align edges.** Elements in one column share a left edge. Elements in one row share a baseline or center line. Page title, section title, cards, and tabs in the same content area start on the same line.
4. **Keep density even.** Give similar items similar padding and similar row heights. Do not let one region be cramped while the next is loose without a reason.
5. **Use few radii.** Pick a small set of corner radii and assign them by role: outer container, inner card, control, badge. Nested corners follow the outer corner, so an inner radius is not larger than the outer one.
6. **Nest surfaces on purpose.** Use a change of surface to show that items belong to a group. Do not stack borders, shadows, and tinted backgrounds on the same edge.
7. **Separate with the lightest means.** Prefer spacing, then a surface change, then a thin line. Use a line only when spacing alone does not separate the groups.
8. **Measure before you finish.** Check the built screen against the scale and the alignment lines at the sizes it ships for, and fix every gap and edge that is off.

## Icons and color

Icons and color guide the eye. Mixed icon styles and color spread everywhere turn guidance into noise.

1. **Use one icon family.** All icons in the interface come from one set, or match one set in stroke width, size, corner style, and level of detail. Do not mix outline, filled, and glyph styles without a role for each.
2. **Give each icon one meaning.** The same icon means the same thing everywhere, and one thing does not get two different icons. An icon that does not clearly stand for its item is replaced or removed.
3. **Pair icons with labels.** Navigation items, tabs, and actions show a text label next to the icon. An icon alone is allowed only for a well known control, and then it has an accessible name.
4. **Color marks a group or a state.** Give colored icon backgrounds only to one kind of item, and keep the other icons neutral. Color that appears on everything marks nothing.
5. **Use the accent sparingly.** Pick one accent color and use it for the few elements that need emphasis. Do not use the accent for decoration.
6. **Keep status colors stable.** Each status has one color and one word across the screen. A status that needs attention and a status that is fine look different, and the difference does not rely on color alone: add a word, an icon, or a shape.
7. **Keep badges quiet.** A count next to a navigation item is plain text unless the count needs action. A badge is for a state a person must notice. Do not put a pill around every number.
8. **Keep indicators meaningful.** A dot, marker, or highlight means one thing, and the same thing everywhere. Remove indicators that mean nothing.

## Content

A screen speaks to a person, not to the system behind it. Internal names, codes, and mismatched labels make a working screen feel unfinished.

1. **Use the person's words.** Label items with the names people use for them. Do not show internal identifiers, database keys, codes, or placeholder text unless the person needs that value to do the task.
2. **Show the category, not the record key.** When an item belongs to a category, show the category. Keep the identifier available where the task needs it.
3. **Match labels to state.** The words around a value agree with its state. A status, a date label, and an amount do not contradict each other.
4. **Make data agree.** Totals, parts, counts, and percentages on one screen agree with each other. A count next to a group equals the items in that group. Sample data follows the same rules as real data.
5. **Keep one name per thing.** The same page, item, or action has the same name in navigation, breadcrumbs, headings, and tabs, unless the request asks for a different name.
6. **Say what a value is.** Every value has a label or a unit that says what it measures and for which period. A change shows what it is compared with, or the comparison is clear from the screen.
7. **Remove repeated information.** Do not show the same date, value, or label twice in one item.
8. **Do not invent content.** Use the content the request or the data gives. Do not add labels, metrics, or claims the product does not have.
