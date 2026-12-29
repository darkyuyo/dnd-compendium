"""Write the Astarion's Book of Hungers content (backgrounds and feats).

usage: python -X utf8 scripts/astarion/build.py

Same .txt formats as scripts/arcana (its functions are reused). Safe to run again: it replaces its own entries.
The book's dhampir is the same species as in Ravenloft: The Horrors Within, so it is not repeated.
"""
import importlib.util, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("arcana_build", os.path.join(HERE, "../arcana/build.py"))
ab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ab)
eb = ab.eb

ab.HERE = HERE
ab.SRC = eb.SRC = {"source": "astarion"}
eb.src, eb.replace = ab.src, ab.replace
eb.TOOL.update({"tal": ("Herramientas de tallista de madera", "Woodcarver's Tools")})

if __name__ == "__main__":
    eb.names(); ab.add_feats(); eb.add_backgrounds()
