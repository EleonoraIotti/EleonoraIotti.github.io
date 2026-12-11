/**
 * SIMPLE RULES:
 * 
 * a \land b |- a
 * a \land b |- b
 * a, b |- a \land b
 * a |- a \lor b
 * b |- a \lor b
 * a, a \Rightarrow b |- b
 * \bot |- a
 * a, \lnot a |- \bot
 * 
 */

class Rule {

    constructor(AST) {

        this.premises = undefined;

        this.conclusion = AST;

        this.error = "";

    }

    run() {

        this.premises = this.extract_premises();

        return this.premises;

    }

    extract_premises() {}

    check_conclusion(gate) {

        return Object.keys(this.conclusion).length == 1 && Object.keys(this.conclusion)[0] == gate;

    }

}

class Side_Rule extends Rule {

    constructor(AST, side) {

        super(AST);

        this.side = side;

    }

    check_side() {

        return ( this.side == "left" || this.side == "right" );

    }

}

class Conditional_Rule extends Rule {

    constructor(AST) {

        super(AST);

        this.auxiliary_premises = [];

    }

}

class AND_Elimination extends Side_Rule {

    extract_premises() {

        if ( !super.check_side() ) {

            this.error = "Invalid side";

            return undefined;
        }

        var other_side = this.side == "left" ? "right" : "left";

        var other_formula = prompt("Insert " + other_side + " formula");

        var result = AST.parse(other_formula);

        if ( !result.AST ) {

            this.error = result.errors.global_error;

            return undefined;

        }

        var tree = {};

        if (this.side == "left") {

            tree[TOKENS.and] = {
                left : this.conclusion,
                right : result.AST
            }

        } else {

            tree[TOKENS.and] = {
                left : result.AST,
                right : this.conclusion,
            }

        }

        return [tree];

    }

}

class AND_Introduction extends Rule {

    constructor(AST) {
        super(AST);
    }

    check_conclusion() {
        return super.check_conclusion(TOKENS.and);
    }

    extract_premises() {

        if ( !this.check_conclusion() ) {

            this.error = "Invalid formula";

            return undefined;

        }

        var formula_1 = this.conclusion[TOKENS.and].left;
        var formula_2 = this.conclusion[TOKENS.and].right;

        return [formula_1, formula_2];

    }

}

class OR_Introduction extends Side_Rule {

    check_conclusion() {
        return super.check_conclusion(TOKENS.or);
    }

    extract_premises() {

        if ( !super.check_side() ) {

            this.error = "Invalid side " + this.side;

            return undefined;
        }

        if ( !this.check_conclusion() ) {

            this.error = "Invalid formula " + JSON.stringify(this.conclusion);

            return undefined;

        }

        var formula = this.conclusion[TOKENS.or][this.side];

        return [formula];

    }

}


class Modus_Ponens extends Rule {

    constructor(AST) {
        super(AST);
    }

    extract_premises() {

        var formula = prompt("Insert premise formula");

        var result = AST.parse(formula);
    
        if ( !result.AST ) {

            this.error = result.errors.global_error;

            return undefined;

        }

        var tree = {};

        tree[TOKENS.implies] = {
            left : result.AST,
            right : this.conclusion,
        }

        return [result.AST, tree];
    }

}

class BOT_Elimination extends Rule {
    
    constructor(AST) {
        super(AST);
    }

    extract_premises() {
        return [{atom : TOKENS.bottom}];
    }

}

class NOT_Elimination extends Rule {

    constructor(AST) {
        super(AST);
    }

    check_conclusion() {
        return super.check_conclusion("atom") && this.conclusion.atom == TOKENS.bottom;
    }

    extract_premises() {

        if ( !this.check_conclusion() ) {

            this.error = "Invalid formula " + JSON.stringify(this.conclusion);

            return undefined;

        }

        var formula = prompt("Insert formula");

        var result = AST.parse(formula);

        if ( !result.AST ) {

            this.error = result.errors.global_error;

            return undefined;

        }

        var tree = {};

        tree[TOKENS.not] = {
            left : result.AST
        };

        return [result.AST, tree];

    }

}

/**
 * CONDITIONAL RULES:
 * 
 * a \lor b, [a] c, [b] c |- c
 * [a] b |- a \Rightarrow b
 * [a] \bot |- \lnot a
 * [\lnot a] \bot |- a
 * 
 */

class OR_Elimination extends Conditional_Rule {

    check_premise(formula) {
        return Object.keys(formula).length == 1 && Object.keys(formula)[0] == TOKENS.or
    }

    extract_premises() {

        var formula = prompt("Insert formula");

        var result = AST.parse(formula);

        if ( !result.AST ) {

            this.error = result.errors.global_error;

            return undefined;

        }

        if ( !this.check_premise(result.AST) ) {

            this.error = "Invalid or premise";

            return undefined;

        }

        this.auxiliary_premises = [{}, result.AST[TOKENS.or].left, result.AST[TOKENS.or].right];

        return [result.AST, this.conclusion, this.conclusion];

    }

}


class Conditional_Introduction extends Conditional_Rule {

    check_conclusion() {
        return super.check_conclusion(TOKENS.implies);
    }

    extract_premises() {

        if ( !this.check_conclusion() ) {

            this.error = "Invalid formula";

            return undefined;

        }

        this.auxiliary_premises = [this.conclusion[TOKENS.implies].left];

        return [this.conclusion[TOKENS.implies].right];

    }

}


class NOT_Introduction extends Conditional_Rule {

    check_conclusion() {
        return super.check_conclusion(TOKENS.not);
    }

    extract_premises() {

        if ( !this.check_conclusion() ) {

            this.error = "Invalid formula";

            return undefined;

        }

        this.auxiliary_premises = [this.conclusion[TOKENS.not].left];

        return [{atom : TOKENS.bottom}];

    }

}


class RAA extends Conditional_Rule {

    extract_premises() {

        var formula = {};

        formula[TOKENS.not] = {
            left: this.conclusion
        };

        this.auxiliary_premises = [formula];

        return [{atom : TOKENS.bottom}];

    }

}