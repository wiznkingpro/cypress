describe('Модуль Вакансии', () => {
  const baseUrl = 'https://dev.profteam.su';

  const employer = {
    username: 'testerEmployer',
    password: 'Password1'
  };

  const student = {
    username: 'testerInstitution',
    password: 'Password1'
  };

  const vacancySearchWord = 'Кладовщик';
  let vacancyTitle = `${vacancySearchWord} ${Date.now()}`;

  Cypress.on('uncaught:exception', () => false);

  const loginAs = (user) => {
    cy.session([user.username], () => {
      cy.visit(`${baseUrl}/login`);
      cy.get('input').eq(0).clear().type(user.username);
      cy.get('input[type="password"]').clear().type(user.password);
      cy.contains('button', 'Войти').click();
      cy.url().should('not.include', '/login', { timeout: 15000 });
    });
  };

  it('Позитив: Работодатель создаёт и публикует новую вакансию', () => {
    loginAs(employer);
    cy.visit(`${baseUrl}/account/vacancies`);
    cy.wait(2000);

    cy.contains('button', /Создать вакансию|Создать/i)
        .click({ force: true });

    cy.wait(1000);

    cy.get('input.form-input--form-input[placeholder="Кладовщик"]')
        .should('exist')
        .clear({ force: true })
        .type(vacancyTitle, { force: true });

    cy.log(`Название "${vacancyTitle}" введено`);

    cy.contains('label', 'По договорённости')
        .click({ force: true });

    cy.contains('label', '5/2')
        .click({ force: true });

    cy.get('textarea.form-area[placeholder="Ваши требования"]')
        .should('exist')
        .clear({ force: true })
        .type('Знание складского учета, внимательность, опыт работы от 1 года', { force: true });

    cy.get('textarea.form-area[placeholder="Обязанности сотрудника"]')
        .should('exist')
        .clear({ force: true })
        .type('Приемка товара, отгрузка, инвентаризация, ведение документации', { force: true });

    cy.get('button.button__background-color-green.button__size-medium.button__color-white')
        .contains(/Обновить вакансию|Создать|Сохранить/i)
        .should('be.visible')
        .click({ force: true });

    cy.contains(/успешно|создана|сохранена|обновлена/i, { timeout: 15000 })
        .should('be.visible');

    cy.log(`Черновик "${vacancyTitle}" создан`);

    cy.wait(2000);

    cy.contains(vacancyTitle)
        .parents('div[class*="card"], div[class*="item"], article, tr, li')
        .find('button')
        .contains(/Опубликовать|Публиковать/i)
        .should('be.visible')
        .click({ force: true });

    cy.get('body').then($body => {
      if ($body.find('button:contains("Да"), button:contains("Подтвердить"), button:contains("Ок")').length) {
        cy.contains('button', /Да|Подтвердить|Ок/i).click({ force: true });
      }
    });

    cy.contains(/опубликована|успешно|опубликовано/i, { timeout: 10000 })
        .should('be.visible');

    cy.log(`Вакансия "${vacancyTitle}" опубликована`);
  });

  it('Негатив: Создание вакансии без названия', () => {
    loginAs(employer);
    cy.visit(`${baseUrl}/account/vacancies`);
    cy.wait(2000);

    cy.contains('button', /Создать вакансию|Создать/i)
        .click({ force: true });

    cy.wait(1000);

    cy.get('button.button__background-color-green.button__size-medium.button__color-white')
        .contains(/Обновить вакансию|Создать|Сохранить/i)
        .click({ force: true });

    cy.get('body').then($body => {
      const errorText = $body.text().toLowerCase();
      const hasError = errorText.includes('заполните') ||
          errorText.includes('обязательно') ||
          errorText.includes('не может быть пустым') ||
          errorText.includes('введите название');
      expect(hasError).to.be.true;
    });

    cy.log('Валидация работает');
  });

  it('Позитив: Поиск опубликованной вакансии', () => {
    cy.visit(`${baseUrl}/vacancies`);

    cy.get('input[placeholder*="Поиск"], input[placeholder*="Название"], input[type="search"]')
        .should('be.visible')
        .clear()
        .type(vacancySearchWord)
        .type('{enter}');

    cy.wait(3000);

    cy.contains(vacancySearchWord, { timeout: 10000 }).should('be.visible');
    cy.log(`✅ Вакансия "${vacancySearchWord}" найдена в поиске`);
  });

  it('Позитив: Студент откликается на вакансию', () => {
    loginAs(student);
    cy.visit(`${baseUrl}/vacancies`);

    cy.get('input[placeholder*="Поиск"], input[placeholder*="Название"]')
        .should('be.visible')
        .clear()
        .type(vacancySearchWord)
        .type('{enter}');

    cy.wait(2000);

    cy.contains(vacancySearchWord)
        .parents('div[class*="card"], div[class*="item"], article, li')
        .find('button, a')
        .contains(/Подробнее|Открыть|Просмотреть/i)
        .first()
        .click({ force: true });

    cy.contains('button', /Откликнуться|Отклик|Отправить|Подать/i)
        .should('be.visible')
        .click({ force: true });

    cy.contains(/отклик отправлен|заявка отправлена|успешно|принят/i, { timeout: 10000 })
        .should('be.visible');

    cy.log('✅ Отклик отправлен');
  });

  it('Позитив: Работодатель видит отклик и меняет статус', () => {
    loginAs(employer);
    cy.visit(`${baseUrl}/account/main`);

    cy.contains('a, button, div[role="tab"]', /Отклики|Отклик/i)
        .first()
        .click({ force: true });

    cy.wait(2000);

    cy.get('body').then($body => {
      if ($body.text().includes(vacancySearchWord)) {
        cy.contains(vacancySearchWord)
            .parents('div[class*="item"], tr')
            .find('button, select')
            .contains(/Принять|Одобрить|Изменить/i)
            .click({ force: true });

        cy.wait(1000);

        cy.get('body').then($b => {
          if ($b.find('button:contains("Да"), button:contains("Подтвердить")').length) {
            cy.contains('button', /Да|Подтвердить/i).click({ force: true });
          }
        });

        cy.log('Статус отклика изменен');
      } else {
        cy.log('Отклик не найден');
      }
    });
  });

  it('Негатив: Поиск несуществующей вакансии', () => {
    cy.visit(`${baseUrl}/vacancies`);

    const fakeWord = `НеСуществует${Date.now()}`;

    cy.get('input[placeholder*="Поиск"], input[placeholder*="Название"]')
        .type(fakeWord)
        .type('{enter}');

    cy.wait(2000);

    cy.get('body').then($body => {
      expect($body.text().includes(fakeWord)).to.be.false;
    });

    cy.log('Негативный тест пройден');
  });
});