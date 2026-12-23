import content from './content.yaml';

try {
  // Theme
  // Three themes rather than a dark switch, so the control lists them instead of
  // flipping between two. The trigger wears the active theme's glyph.
  const themeMenu = document.getElementById('theme-menu');
  const themeIcon = document.getElementById('theme-icon');

  const themeIcons = {
    light: 'light_mode',
    night: 'dark_mode',
    vi: 'palette',
  };

  // VI carries daisyUI's default and prefersdark markers, so an unset data-theme
  // means VI for everyone rather than a light or dark guess from the OS.
  const defaultTheme = 'vi';

  if (themeMenu && themeIcon) {
    const activeTheme = () => document.documentElement.dataset.theme || defaultTheme;

    const syncTheme = () => {
      const theme = activeTheme();

      themeIcon.textContent = themeIcons[theme] ?? themeIcons.light;

      themeMenu.querySelectorAll('[data-theme-value]').forEach(option => {
        option.classList.toggle('menu-active', option.dataset.themeValue === theme);
      });
    };

    themeMenu.addEventListener('click', (event) => {
      const option = event.target.closest('[data-theme-value]');

      if (!option) return;

      document.documentElement.dataset.theme = option.dataset.themeValue;
      localStorage.setItem('theme', option.dataset.themeValue);

      syncTheme();

      // The dropdown opens on focus, so it only closes once focus leaves it.
      document.activeElement?.blur();
    });

    syncTheme();
  }

  // Icons
  // The icon tile is white so monochrome brand marks stay legible in both themes.
  // The placeholder glyph needs the opposite, so it drops any inherited background.
  const iconPlaceholderHTML = (className) => `
    <span class="material-symbols-rounded flex items-center justify-center ${className.replace(/\bbg-\S+/g, '').trim()} bg-base-200">image_not_supported</span>
  `;

  const iconHTML = (src, className, alt) => src
    ? `<img class="${className}" src="${src}" alt="${alt}" data-icon />`
    : iconPlaceholderHTML(className);

  // A bus protocol or an installer has no brand mark to borrow. Initials read as
  // deliberate where the placeholder glyph reads as an image that failed to load.
  const initialsHTML = (name, className) => `
    <span class="${className.replace(/\bbg-\S+/g, '').trim()} bg-base-200 flex items-center justify-center text-[0.625rem] font-semibold">${name.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase()}</span>
  `;

  const skillIconHTML = (item, className) => item['icon-src']
    ? iconHTML(item['icon-src'], className, `${item.name} icon`)
    : initialsHTML(item.name, className);

  document.addEventListener('error', (event) => {
    const image = event.target;

    if (image.tagName !== 'IMG') return;

    if (image.hasAttribute('data-thumb')) {
      image.remove();
    } else if (image.hasAttribute('data-icon')) {
      image.outerHTML = iconPlaceholderHTML(image.className);
    }
  }, true);

  // Profile elements
  const profileElementMapping = {
    'profile-name': 'name',
    'profile-image-src': 'image-src',
    'profile-title': 'title',
    'profile-title-alt': 'title-alt',
    'profile-summary': 'summary',
  };

  for (const elementId in profileElementMapping) {
    const property = profileElementMapping[elementId];
    const element = document.getElementById(elementId);

    if (element) {
      if (elementId === 'profile-image-src') {
        element.src = content.profile[property];
      } else {
        element.textContent = content.profile[property];
      }
    }
  }

  // Timeline
  const timeline = content.timeline;
  const timelineContainer = document.getElementById('timeline-container');

  timeline.forEach((event, index) => {
    const isFirst = index === 0;
    const isEven = index % 2 === 0;

    const leftContent = isEven ? `
        <div class="timeline-start timeline-box font-medium">
        ${event.content}
        <br />
        <span class="${isFirst ? 'text-secondary' : 'text-primary'} text-xs italic">${event.details}</span>
      </div>` : `
      <div class="timeline-start italic text-sm">${event.year}</div>
    `;

    const rightContent = isEven ? `
      <div class="timeline-end italic text-sm">${event.year}</div>` : `
      <div class="timeline-end timeline-box font-medium">
        ${event.content}
        <br />
        <span class="text-primary text-xs italic">${event.details}</span>
      </div>
    `;

    // The gap either side of the current role takes that entry's own accent rather
    // than base-300, which sat so close to the panel that the line looked broken.
    const hrBefore = isFirst ? '' : (index === 1 ? '<hr class="bg-secondary" />' : '<hr class="bg-primary" />');
    const hrAfter = isFirst ? '<hr class="bg-secondary" />' : (index === timeline.length - 1 ? '' : '<hr class="bg-primary" />');

    const eventHTML = `
      <li>
        ${hrBefore}
        ${leftContent}
        <div class="timeline-middle">
          <span class="material-symbols-rounded align-middle ${isFirst ? 'text-secondary' : 'text-primary'}">trip_origin</span>
        </div>
        ${rightContent}
        ${hrAfter}
      </li>
    `;

    timelineContainer.innerHTML += eventHTML;
  });

  // Projects
  const projectNames = new Set(content.projects.map(project => project.name));
  const projects = content.projects.filter(project => project.featured !== false);
  const projectsContainer = document.getElementById('projects-container');

  projects.forEach(project => {
    const buttonsHTML = project.buttons?.map(button => {
      // `icon` names a Material Symbol, for actions with no brand mark to use.
      const icon = button.icon
        ? `<span class="material-symbols-rounded text-base leading-none">${button.icon}</span>`
        : button['icon-src']
        ? iconHTML(button['icon-src'], 'size-4', `${button.label} icon`)
        : '';

      // Custom schemes such as minecraft:// hand off to an installed app, so they
      // must not open a tab that would be left blank when no handler exists.
      const opensTab = /^https?:/i.test(button.link ?? '');

      return button.link ? `
        <a href="${button.link}" class="btn btn-secondary btn-sm"${opensTab ? ' target="_new"' : ''}>
          ${icon}
          <span>${button.label}</span>
        </a>
      ` : `
        <span class="btn btn-secondary btn-sm btn-disabled" tabindex="-1" role="button" aria-disabled="true">
          ${icon}
          <span>${button.label}</span>
        </span>
      `;
    }).join('') || '';

    const cardHTML = `
      <div class="carousel-item lg:w-full">
        <div class="card card-sm image-full bg-base-100 w-80 h-64 shadow-sm lg:w-full">
          <figure class="bg-neutral">
            ${project['thumbs-src'] ? `<img src="${project['thumbs-src']}" alt="${project.name} thumbnail" data-thumb />` : ''}
          </figure>
          <div class="card-body">
            <h2 class="card-title">
              ${iconHTML(project['icon-src'], 'size-10 shadow-md rounded', `${project.name} icon`)}
              ${project.name}
              ${project.new ? '<span class="badge badge-primary badge-sm">NEW</span>' : ''}
              ${!!project.label ? `<span class="badge badge-neutral badge-sm uppercase">${project.label}</span>` : ''}
            </h2>
            <p class="text-justify text-xs">${project.desc}</p>
            <div class="card-actions justify-end">
              ${buttonsHTML}
            </div>
          </div>
        </div>
      </div>
    `;

    projectsContainer.innerHTML += cardHTML;
  });

  // Skills
  const skills = content.skills;
  const skillsContainer = document.getElementById('skills-container');

  const levelLabels = {
    1: 'Basic',
    2: 'Pre Intermediate',
    3: 'Intermediate',
    4: 'Proficient',
    5: 'Advanced',
  };

  skills.forEach(skillCategory => {
    const skillCategoryName = skillCategory.name;
    const skillCategoryContent = skillCategory.content;

    let subcategoriesHTML = '';

    // An icon-only group is a heading over a mark or two, so a run of them shares
    // one line instead of each taking a row. They stay separate groups with their
    // own headings; only the line is shared.
    let iconOnlyRun = [];

    const flushIconOnlyRun = () => {
      if (!iconOnlyRun.length) return;

      subcategoriesHTML += `
        <div class="flex flex-wrap gap-x-8">
          ${iconOnlyRun.map(group => `<div>${group}</div>`).join('')}
        </div>
      `;

      iconOnlyRun = [];
    };

    skillCategoryContent.forEach(subcategory => {
      const subcategoryType = Object.keys(subcategory)[0];
      const subcategoryData = subcategory[subcategoryType];

      const isRated = subcategoryData.type === 'rated';
      const headingHTML = `<h3 class="font-medium capitalize">${subcategoryType}</h3>`;

      if (isRated) {
        flushIconOnlyRun();

        subcategoriesHTML += headingHTML;
        subcategoriesHTML += `<ul>`;

        subcategoryData.items.forEach(item => {
          const levelBars = Array.from({ length: 5 }, (_, index) => `
            <div class="h-2 w-full rounded ${index < item.level ? (item.level === 5 ? 'bg-secondary' : 'bg-primary') : 'bg-base-300'}" data-level-bar></div>
          `).join('');

          const usedIn = (item['used-in'] ?? []).filter(name => {
            if (projectNames.has(name)) return true;

            console.warn(`Skill "${item.name}" references unknown project "${name}".`);
            return false;
          });

          // Both variants are rendered; fitUsedInBadges() picks one once the row
          // has been laid out, since whether the names fit depends on card width.
          const usedInHTML = !usedIn.length ? '' : `
            <span class="flex gap-1" data-used-in>
              <span class="flex gap-1" data-variant="full">
                ${usedIn.map(name => `<span class="badge badge-ghost badge-xs">${name}</span>`).join('')}
              </span>
              <span class="hidden" data-variant="short">
                <span class="tooltip" data-tip="${usedIn.join(', ')}" title="${usedIn.join(', ')}">
                  <span class="badge badge-ghost badge-xs">${usedIn.length} Project${usedIn.length === 1 ? '' : 's'}</span>
                </span>
              </span>
            </span>
          `;

          subcategoriesHTML += `
            <li class="flex items-center gap-3 pb-2">
              ${skillIconHTML(item, 'size-10 min-w-10 object-contain rounded bg-white p-1')}
              <div class="w-full">
                <div class="flex justify-between gap-2">
                  <span class="font-medium">${item.name}</span>
                  <span class="text-sm">${levelLabels[item.level] ?? 'Unknown'}</span>
                </div>
                <div class="flex gap-2 py-2">
                  ${levelBars}
                </div>
                <div class="flex flex-wrap items-center justify-between gap-1 text-xs" data-skill-meta>
                  <span data-desc>${item.desc}</span>
                  ${usedInHTML}
                </div>
              </div>
            </li>
          `;
        });

        subcategoriesHTML += `</ul>`;
      } else {
        const itemsHTML = subcategoryData.items.map(item => `
          <li class="tooltip" data-tip="${item.name}">
            ${skillIconHTML(item, 'size-10 min-w-10 object-contain rounded bg-white p-1')}
          </li>
        `).join('');

        iconOnlyRun.push(`${headingHTML}<ul class="flex flex-wrap gap-3 py-2">${itemsHTML}</ul>`);
      }
    });

    flushIconOnlyRun();

    const skillCategoryHTML = `
      <div class="carousel-item lg:mb-4 lg:block lg:w-full lg:break-inside-avoid">
        <div class="card card-sm bg-base-100 w-80 shadow-sm lg:w-full">
          <div class="card-body">
            <h2 class="card-title">${skillCategoryName}</h2>
            ${subcategoriesHTML}
          </div>
        </div>
      </div>
    `;

    skillsContainer.innerHTML += skillCategoryHTML;
  });

  // Show every project name when the row has space for it, otherwise collapse to
  // a count. Reads are batched after the writes to avoid a reflow per row.
  const fitUsedInBadges = () => {
    const groups = [...document.querySelectorAll('[data-used-in]')];

    groups.forEach(group => {
      group.querySelector('[data-variant="full"]').classList.remove('hidden');
      group.querySelector('[data-variant="short"]').classList.add('hidden');
    });

    const overflowing = groups.filter(group => {
      const row = group.closest('[data-skill-meta]');
      const full = group.querySelector('[data-variant="full"]');
      const desc = row.querySelector('[data-desc]');

      if (full.scrollWidth > row.clientWidth) return true;
      if (!desc.textContent.trim()) return false;

      return full.getBoundingClientRect().top - desc.getBoundingClientRect().top > 1;
    });

    overflowing.forEach(group => {
      group.querySelector('[data-variant="full"]').classList.add('hidden');
      group.querySelector('[data-variant="short"]').classList.remove('hidden');
    });
  };

  fitUsedInBadges();
  window.addEventListener('resize', fitUsedInBadges);
  document.fonts?.ready.then(fitUsedInBadges);

  // Tooling used across every category
  const toolingContainer = document.getElementById('tooling-container');

  if (toolingContainer && content.tooling) {
    toolingContainer.innerHTML = content.tooling.map(tool => `
      <li class="tooltip" data-tip="${tool.name}">
        ${iconHTML(tool['icon-src'], 'size-8 min-w-8 object-contain rounded bg-white p-1', `${tool.name} icon`)}
      </li>
    `).join('');
  }

} catch (error) {
  console.error('Error parsing or processing YAML:', error);
}
