function toggle_hypothesis() {

    THINGS.hp.hidden = !THINGS.hp.hidden;
    THINGS.hp_formatted.hidden = !THINGS.hp_formatted.hidden;

    this.innerHTML = (THINGS.hp.hidden) ? "+" : "-";

}

function test_hp() {

    if (!!THINGS.hp.value) {
        THINGS.toggle_hp.click();
    }

}

function typeset_math_formula() {

    var formula = this.value;
    var hp_th = this.id;

    if (formula == "") {
        THINGS[hp_th + "_formatted"].innerHTML = "&nbsp;";
        return;
    }

    THINGS[hp_th + "_formatted"].innerHTML = "$" + formula + "$";

    MathJax.typeset();

}

function update_id() {

    var cur_id = this.id;

    Object.keys(THINGS.gates).forEach(function (key) {
        THINGS.gates[key].cur_id = cur_id;
    });

}

function add_gate() {

    var gate = this.id;
    var cur_id = this.cur_id;

    THINGS[cur_id].value = THINGS[cur_id].value + " \\" + gate + " ";

    typeset_math_formula.apply(THINGS[cur_id]);

    THINGS[cur_id].focus();

}

var DERIVATION = {};
var HYPOTHESES = {};

var DERIVATION_ELEM_CLASSLIST = [
    "col-10",
    "mx-2",
    "py-2",
    "border-top",
    "border-black",
    "text-center",
];

var DERIVATION_ROW_CLASSLIST = [
    "row",
    "justify-content-center"
]

function apply_classlist(element, classlist) {

    for (let cls of classlist) {
        
        element.classList.add(cls);

    }

}

function reset_tree_derivation() {

    THINGS.tree_derivation.innerHTML = "";

}

function create_root_element() {

    var new_div = document.createElement("div");

    apply_classlist(new_div, DERIVATION_ROW_CLASSLIST);

    new_div.id = "r0";

    var new_sub_div = document.createElement("div");

    apply_classlist(new_sub_div, DERIVATION_ELEM_CLASSLIST);

    new_sub_div.id = "0";

    new_div.appendChild(new_sub_div);

    THINGS.formula = new_sub_div;

    THINGS.tree_derivation.appendChild(new_div);

}

function prepare_tree_derivation() {

    reset_tree_derivation();

    var formula = THINGS.th.value;

    if (formula == "") {
        return;
    }

    THINGS.formula = document.getElementById("0"); // root
    
    if ( !THINGS.formula ) {

        create_root_element();

    }

    var result = AST.parse(formula);

    if ( !result.AST ) {

        THINGS.formula.innerHTML = result.errors.global_error;

        return;

    }

    DERIVATION = new Derivation(result.AST);

    THINGS.formula.innerHTML = "$" + formula + "$";

    MathJax.typeset();

}

function apply_rule() {

    var rule_name = this.id;

    DERIVATION.apply_rule(rule_name, function(result) {

        if ( !result.premises ) {

            alert(result.error);

            return;
        }

        var new_div;

        var parent = THINGS.tree_derivation;

        var previous_element = document.getElementById("r" + (result.conclusion.UID.length - 1));

        var conclusion_div = document.getElementById(result.conclusion.UID).parentElement.parentElement.parentElement;
        
        if (result.conclusion.UID != "0" && conclusion_div.children.length > 1 ) {

                new_div = document.getElementById(result.conclusion.UID).parentElement;

                parent = null;

        } else {

            new_div = document.createElement("div");

            apply_classlist(new_div, DERIVATION_ROW_CLASSLIST);

            new_div.id = "r" + result.conclusion.UID.length;

        }

        var num_cols = 12 / result.premises.length;

        for ( let premise of result.premises ) {

            var formula = AST.stringify(premise.load_content());
    
            var new_sub_div = document.createElement("div");
            new_sub_div.classList.add("col-" + num_cols);
            new_sub_div.classList.add("align-self-end");

            var new_sub_row_div = document.createElement("div");

            apply_classlist(new_sub_row_div, DERIVATION_ROW_CLASSLIST);
            
            var new_sub_row_col_div = document.createElement("div");
            
            apply_classlist(new_sub_row_col_div, DERIVATION_ELEM_CLASSLIST);

            new_sub_row_col_div.id = premise.UID;
            new_sub_row_col_div.innerHTML = "$" + formula + "$";

            new_sub_row_div.appendChild(new_sub_row_col_div);
            new_sub_div.appendChild(new_sub_row_div);

            if (!! parent) {
                new_div.appendChild(new_sub_div);
            } else {
                new_div.insertBefore(new_sub_div, new_div.firstChild);
            }

        }

        if (!! parent) {
            parent.insertBefore(new_div, previous_element);
        }

        MathJax.typeset();

    });

}

var THINGS = {};

function __init_things() {

    THINGS.hp = document.getElementById("hp");
    THINGS.th = document.getElementById("th");
    THINGS.hp_formatted = document.getElementById("hp_formatted");
    THINGS.th_formatted = document.getElementById("th_formatted");
    THINGS.toggle_hp = document.getElementById("toggle_hp");

    THINGS.gates = {};

    document.querySelectorAll(".gate").forEach(function(element) {
        THINGS.gates[element.id] = element;
    });

    THINGS.tree_derivation = document.getElementById("tree_derivation");

    THINGS.rules = {};

    document.querySelectorAll(".rule").forEach(function(element) {
        THINGS.rules[element.id] = element;
    });

}


function main() {

    __init_things();

    console.log("********************");
    console.log("* Welcome visitor! *");
    console.log("********************");

    THINGS.toggle_hp.addEventListener("click", toggle_hypothesis);

    THINGS.hp.addEventListener("input", typeset_math_formula);
    THINGS.th.addEventListener("input", typeset_math_formula);
    THINGS.hp.addEventListener("focus", update_id);
    THINGS.th.addEventListener("focus", update_id);

    Object.keys(THINGS.gates).forEach(function (key) {
        THINGS.gates[key].addEventListener("click", add_gate);
    });

    document.getElementById("go").addEventListener("click", prepare_tree_derivation);
    
    Object.keys(THINGS.rules).forEach(function (key) {
        THINGS.rules[key].addEventListener("click", apply_rule);
    });

    typeset_math_formula.apply(THINGS.hp);
    typeset_math_formula.apply(THINGS.th);

    test_hp();

}

document.addEventListener("DOMContentLoaded", main);