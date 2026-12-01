# Floating-point from the bits up

[Start with Lesson 1, Inside a C float](lessons/0001-inside-a-c-float.html). Work the exercises on paper and in C before opening the solutions.

The [course roadmap](index.html) runs from binary representation to writing and testing a binary32 adder. See the [IEEE 754 audit and study plan](reference/ieee-754-study-plan.html) for the standard links, checked claims, and exercises mapped to every clause and annex.

Keep the [binary32 and binary64 reference](reference/ieee-binary-formats.html) handy when inspecting values.

The [fixed-point and BCD lessons](index.html#fixed-point) include runnable C exercises on scaled integers, checked and saturating arithmetic, and packed decimal fields from current hardware and software.

The [mission](MISSION.md) sets the scope. The [source list](RESOURCES.md) points to the standards, manuals, and implementations used throughout.

## Add a lesson

Open your local clone in Codex with the Matt Pocock Skills plugin enabled. Type `$` in the chat composer and select `mattpocock-skills:teach`. [Install the plugin](https://github.com/mattpocock/skills#1-get-the-skills) · [Read the teach skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/teach/SKILL.md)

> Continue the floating-point course with one short lesson. Ask me to predict a bit pattern or numerical result, then give me a small C exercise to check my prediction.

Ask the agent to read `MISSION.md` for the course goals and pick a primary reading from `RESOURCES.md`. Have it follow the existing lessons, reuse `assets/course.css`, and save the next numbered HTML lesson under `lessons/`. Keep fixed-point and BCD lessons in their own numbered sequence under `lessons/fixed-point/`. Link the new lesson from `index.html` and open the link in your browser.

Your progress stays local in `learning-records/`. In a fresh clone, tell the agent what you've already practiced so it can choose where to start.
