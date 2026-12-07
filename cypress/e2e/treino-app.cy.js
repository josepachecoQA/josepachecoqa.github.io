describe("App de treinos — Vitor & Plínio", () => {
  beforeEach(() => {
    cy.visit("/treino/?p=vitor", {
      onBeforeLoad(win) {
        win.localStorage.clear();
      },
    });
  });

  it("abre a área do personal Vitor e cria treino com exercício + GIF", () => {
    cy.contains("h1", "Vitor").should("be.visible");
    cy.get("#btn-new").click();

    cy.get("#field-title").type("Treino Cypress");
    cy.get("#field-aluno").type("Aluno QA");
    cy.get("#btn-add-exercise").click();

    cy.get('.exercise-card [data-field="name"]').type("Agachamento livre");
    cy.get('.exercise-card [data-field="sets"]').clear().type("4");
    cy.get('.exercise-card [data-field="reps"]').clear().type("8-10");
    cy.get('.exercise-card [data-field="gifUrl"]').type(
      "https://example.com/agachamento.gif"
    );

    cy.get("#btn-save").click();
    cy.contains(".toast", "Treino salvo").should("be.visible");

    cy.window().then((win) => {
      const workouts = win.TreinoCore.listWorkouts("vitor");
      expect(workouts).to.have.length(1);
      expect(workouts[0].title).to.eq("Treino Cypress");
      expect(workouts[0].exercises[0].name).to.eq("Agachamento livre");
      expect(workouts[0].exercises[0].gifUrl).to.include("agachamento.gif");

      const alunoUrl = win.TreinoCore.buildAlunoUrl(workouts[0]);
      expect(alunoUrl).to.include("aluno.html");
      expect(alunoUrl).to.include("d=");
      expect(alunoUrl).to.not.include("#d=");
      cy.wrap(alunoUrl).as("alunoUrl");
    });

    cy.get("@alunoUrl").then((alunoUrl) => {
      cy.visit(alunoUrl);
    });

    cy.contains("h1", "Treino Cypress").should("be.visible");
    cy.contains("h2", "Agachamento livre").should("be.visible");
    cy.contains(".chip", "4 séries").should("be.visible");
    cy.get('.exercise-media img[src*="agachamento.gif"]').should("exist");
    cy.contains("button", "Concluir").click();
    cy.contains("button", "Feito").should("be.visible");
    cy.contains("#progress-label", "1 de 1 concluídos").should("be.visible");
  });

  it("abre o tema do Plínio via query", () => {
    cy.visit("/treino/?p=plinio", {
      onBeforeLoad(win) {
        win.localStorage.clear();
      },
    });
    cy.get("html").should("have.attr", "data-theme", "plinio");
    cy.contains("h1", "Plínio").should("be.visible");
  });
});
